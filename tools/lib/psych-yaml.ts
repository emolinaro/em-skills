// Psych safe_load-compatible YAML parsing for the lint and discovery tools.
// The yaml package follows YAML 1.2 core semantics; Ruby's Psych follows 1.1
// semantics. This module replicates the observable Psych scalar-scanner
// behaviors the tools depend on: YAML 1.1 booleans (yes/no/on/off), integer
// spellings (underscores, commas, 0b/0o-style octal prefixes, hex), base-60
// sexagesimals, float spellings, symbol and Time rejection, optional Date
// admission with calendar validation, tagged scalars, and alias rejection.

import { parseDocument, visit, Scalar, type Document } from "yaml";

const PSYCH_TIME =
  /^-?\d{4}-\d{1,2}-\d{1,2}(?:[Tt]|\s+)\d{1,2}:\d\d:\d\d(?:\.\d*)?(?:\s*(?:Z|[-+]\d{1,2}:?(?:\d\d)?))?$/;
const PSYCH_DATE = /^\d{4}-(?:1[012]|0\d|\d)-(?:[12]\d|3[01]|0\d|\d)$/;
const PSYCH_TRUE = /^(?:yes|true|on)$/i;
const PSYCH_FALSE = /^(?:no|false|off)$/i;
const PSYCH_NULL = /^null$/i;
const TEXTUAL = /^[^\d.:-]?[A-Za-z_\s!@#$%^&*(){}<>|/\\~;=]+/;
const PSYCH_SYMBOL = /^:./;
const SEXAGESIMAL_INT = /^[-+]?[0-9][0-9_]*(:[0-5]?[0-9]){1,2}$/;
const SEXAGESIMAL_FLOAT = /^[-+]?[0-9][0-9_]*(:[0-5]?[0-9]){1,2}\.[0-9_]*$/;
const PSYCH_FLOAT =
  /^(?:[-+]?([0-9][0-9_,]*)?\.[0-9]*([eE][-+][0-9]+)?|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/;
const PSYCH_INFINITY = /^[-+]?\.(?:inf|Inf|INF)$/;
const PSYCH_NAN = /^\.(?:nan|NaN|NAN)$/;
const PSYCH_INTEGER =
  /^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?(?:0|[1-9][0-9_]*)|[-+]?0x[0-9a-fA-F_]+)$/;

const TAG_STR = "tag:yaml.org,2002:str";
const TAG_FLOAT = "tag:yaml.org,2002:float";
const TAG_INT = "tag:yaml.org,2002:int";
const TAG_TIMESTAMP = "tag:yaml.org,2002:timestamp";
const TAG_BINARY = "tag:yaml.org,2002:binary";

const internedDates = new Map<string, PsychDate>();
const internedFloats = new Map<string, PsychFloat>();

class PsychDate {
  readonly iso: string;

  constructor(iso: string) {
    this.iso = iso;
  }

  toString(): string {
    return this.iso;
  }
}

class PsychFloat {
  readonly value: number;

  constructor(value: number) {
    this.value = value;
  }

  toString(): string {
    return rubyFloatToString(this.value);
  }
}

function psychDate(iso: string): PsychDate {
  let instance = internedDates.get(iso);
  if (instance === undefined) {
    instance = new PsychDate(iso);
    internedDates.set(iso, instance);
  }
  return instance;
}

function psychFloat(value: number): PsychFloat {
  const key = String(value);
  let instance = internedFloats.get(key);
  if (instance === undefined) {
    instance = new PsychFloat(value);
    internedFloats.set(key, instance);
  }
  return instance;
}

function rubyFloatToString(value: number): string {
  if (Number.isNaN(value)) return "NaN";
  if (value === Number.POSITIVE_INFINITY) return "Infinity";
  if (value === Number.NEGATIVE_INFINITY) return "-Infinity";
  if (Object.is(value, -0)) return "-0.0";
  if (value === 0) return "0.0";
  const absolute = Math.abs(value);
  if (absolute >= 1e16 || absolute < 1e-4) {
    const [mantissa, exponent] = value.toExponential().split("e");
    const decorated = mantissa.includes(".") ? mantissa : `${mantissa}.0`;
    const exponentSign = exponent[0];
    const exponentDigits = exponent.slice(1).padStart(2, "0");
    return `${decorated}e${exponentSign}${exponentDigits}`;
  }
  const text = value.toString();
  return text.includes(".") || text.includes("e") ? text : `${text}.0`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function validCalendarDate(text: string): boolean {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (match === null) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  return day >= 1 && day <= daysInMonth(year, month);
}

function sexagesimal(parts: string[]): number {
  let total = 0;
  for (let index = 0; index < parts.length; index += 1) {
    total += Number(parts[index].replace(/_/g, "")) * 60 ** Math.abs(index - 2);
  }
  return total;
}

function parsePsychInteger(text: string): number | undefined {
  const sign = text.startsWith("-") ? -1 : 1;
  const body = text.replace(/^[-+]/, "").replace(/[,_]/g, "");
  if (/^0b[0-1]+$/.test(body)) return sign * parseInt(body.slice(2), 2);
  if (/^0x[0-9a-fA-F]+$/.test(body)) return sign * parseInt(body.slice(2), 16);
  if (/^0[0-7]+$/.test(body)) return sign * parseInt(body.slice(1), 8);
  if (/^(?:0|[1-9][0-9]*)$/.test(body)) return sign * Number(body);
  return undefined;
}

function parsePsychFloat(text: string): number | undefined {
  const stripped = text.replace(/[,_]/g, "");
  if (PSYCH_INFINITY.test(stripped)) {
    return stripped.startsWith("-") ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  }
  if (PSYCH_NAN.test(stripped)) return Number.NaN;
  if (/^[-+]?\.$/.test(stripped)) return undefined;
  const numeric = Number(stripped.replace(/\.([Ee]|$)/, "$1"));
  return Number.isNaN(numeric) ? undefined : numeric;
}

function tokenize(value: string, datePermitted: boolean): unknown {
  if (value === "") return null;
  if (TEXTUAL.test(value) || value.includes("\n")) {
    if (value.length > 5) return value;
    if (/^[^ytonf~]/i.test(value)) return value;
    if (value === "~" || PSYCH_NULL.test(value)) return null;
    if (PSYCH_TRUE.test(value)) return true;
    if (PSYCH_FALSE.test(value)) return false;
    return value;
  }
  if (PSYCH_TIME.test(value)) throw new Error("Tried to load unspecified class: Time");
  if (PSYCH_DATE.test(value)) {
    if (!datePermitted) throw new Error("Tried to load unspecified class: Date");
    if (!validCalendarDate(value)) return value;
    return psychDate(value);
  }
  if (PSYCH_INFINITY.test(value) || PSYCH_NAN.test(value)) {
    return psychFloat(parsePsychFloat(value) as number);
  }
  if (PSYCH_SYMBOL.test(value)) throw new Error("Tried to load unspecified class: Symbol");
  if (SEXAGESIMAL_INT.test(value)) {
    return sexagesimal(value.split(":"));
  }
  if (SEXAGESIMAL_FLOAT.test(value)) {
    const parts = value.split(":");
    const last = parts.length - 1;
    parts[last] = `0${parts[last]}`.replace(/^0([0-9_.]+)/, "$1");
    return psychFloat(sexagesimal(parts));
  }
  if (PSYCH_FLOAT.test(value)) {
    const parsed = parsePsychFloat(value);
    if (parsed !== undefined) return psychFloat(parsed);
    return value;
  }
  if (PSYCH_INTEGER.test(value.replace(/[,_]/g, ""))) {
    const parsed = parsePsychInteger(value);
    if (parsed !== undefined) return parsed;
  }
  return value;
}

function resolveTaggedScalar(value: string, tag: string | null, datePermitted: boolean): unknown {
  if (tag === TAG_STR) return value;
  if (tag === TAG_FLOAT) {
    const parsed = parsePsychFloat(value);
    return parsed === undefined ? value : psychFloat(parsed);
  }
  if (tag === TAG_INT) {
    const parsed = parsePsychInteger(value);
    return parsed === undefined ? value : parsed;
  }
  if (tag === TAG_TIMESTAMP) {
    if (/[Tt ]\d{1,2}:\d\d/.test(value)) throw new Error("Tried to load unspecified class: Time");
    if (!datePermitted) throw new Error("Tried to load unspecified class: Date");
    if (!PSYCH_DATE.test(value)) return value;
    if (!validCalendarDate(value)) return value;
    return psychDate(value);
  }
  if (tag === TAG_BINARY) {
    return Buffer.from(value, "base64").toString("utf8");
  }
  return tokenize(value, datePermitted);
}

export interface PsychParseOptions {
  datePermitted: boolean;
}

export function psychParse(text: string, options: PsychParseOptions): unknown {
  const document: Document = parseDocument(text, { uniqueKeys: false });
  if (document.errors.length > 0) throw document.errors[0];
  visit(document, {
    Alias(_key, node) {
      throw new Error(`Unknown alias: ${node.source}`);
    },
    Scalar(_key, node) {
      if (node.type !== Scalar.PLAIN) return undefined;
      const raw = node.source ?? "";
      const tag = typeof node.tag === "string" ? node.tag : null;
      const resolved =
        tag === null
          ? tokenize(raw, options.datePermitted)
          : resolveTaggedScalar(raw, tag, options.datePermitted);
      node.value = resolved;
      return undefined;
    },
  });
  return document.toJS();
}

export function isPsychFloat(value: unknown): value is PsychFloat {
  return value instanceof PsychFloat;
}

export function isPsychDate(value: unknown): value is PsychDate {
  return value instanceof PsychDate;
}

export function rubyNumericEquals(left: unknown, right: unknown): boolean {
  const leftNumeric = typeof left === "number" || left instanceof PsychFloat;
  const rightNumeric = typeof right === "number" || right instanceof PsychFloat;
  if (leftNumeric && rightNumeric) {
    const leftValue = typeof left === "number" ? left : left.value;
    const rightValue = typeof right === "number" ? right : right.value;
    return leftValue === rightValue;
  }
  return left === right;
}
