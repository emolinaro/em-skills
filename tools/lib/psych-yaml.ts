// Psych safe_load-compatible YAML parsing for the lint and discovery tools.
// The yaml package follows YAML 1.2 core semantics; Ruby's Psych follows 1.1
// semantics. This module replicates the observable Psych scalar-scanner and
// to_ruby behaviors the tools depend on: YAML 1.1 booleans (yes/no/on/off),
// integer spellings (underscores, commas, 0b/0o-style octal prefixes, hex)
// with arbitrary precision, base-60 sexagesimals, float spellings, symbol and
// Time rejection, optional Date admission with calendar validation, tagged
// scalars (including shorthand tags and quoted tagged nodes), YAML 1.1 merge
// keys, first-document selection, and alias rejection.

import {
  parseAllDocuments,
  visit,
  Scalar,
  YAMLMap,
  YAMLSeq,
  type Document,
  type Pair,
} from "yaml";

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
const PSYCH_FLOAT = /^(?:[-+]?([0-9][0-9_,]*)?\.[0-9]*([eE][-+][0-9]+)?|[-+]?\.(?:inf|nan))$/i;
const PSYCH_INFINITY = /^[-+]?\.(?:inf)$/i;
const PSYCH_NAN = /^\.(?:nan)$/i;
const PSYCH_INTEGER =
  /^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?(?:0|[1-9][0-9_]*)|[-+]?0x[0-9a-fA-F_]+)$/;

const TAG_STR = "tag:yaml.org,2002:str";
const TAG_FLOAT = "tag:yaml.org,2002:float";
const TAG_BINARY = "tag:yaml.org,2002:binary";
const STR_TAG_FAMILY = /^!(?:str|ruby\/string)(?::(.*))?$/;

const SAFE_INTEGER = 9007199254740991n;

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

function boxInteger(value: bigint): number | bigint {
  if (value > SAFE_INTEGER || value < -SAFE_INTEGER) return value;
  return Number(value);
}

function sexagesimal(parts: string[]): number | bigint {
  let total = 0n;
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index].replace(/_/g, "");
    const numeric = part.includes(".") ? Math.trunc(Number(part)) : Number(part);
    total += BigInt(numeric) * 60n ** BigInt(Math.abs(index - 2));
  }
  return boxInteger(total);
}

function parsePsychInteger(text: string): number | bigint | undefined {
  const negative = text.startsWith("-");
  const body = text.replace(/^[-+]/, "").replace(/[,_]/g, "");
  let value: bigint | undefined;
  if (/^0b[0-1]+$/.test(body)) value = BigInt(`0b${body.slice(2)}`);
  else if (/^0x[0-9a-fA-F]+$/.test(body)) value = BigInt(`0x${body.slice(2)}`);
  else if (/^0[0-7]+$/.test(body)) value = BigInt(`0o${body.slice(1)}`);
  else if (/^(?:0|[1-9][0-9]*)$/.test(body)) value = BigInt(body);
  if (value === undefined) return undefined;
  return boxInteger(negative ? -value : value);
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

function rubyFloatCoercion(tokenized: unknown): PsychFloat {
  if (tokenized instanceof PsychFloat) return tokenized;
  if (typeof tokenized === "number") return psychFloat(tokenized);
  if (typeof tokenized === "bigint") return psychFloat(Number(tokenized));
  if (typeof tokenized === "string") {
    const parsed = parsePsychFloat(tokenized);
    if (parsed !== undefined) return psychFloat(parsed);
    throw new Error(`invalid value for Float(): "${tokenized}"`);
  }
  throw new Error(`can't convert ${String(tokenized)} into Float`);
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
    const integral = sexagesimal(parts.slice(0, last));
    const whole = typeof integral === "bigint" ? Number(integral) : integral;
    const fractional = Number(parts[last]);
    return psychFloat(whole + fractional * 60);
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
  if (tag === TAG_STR || (tag !== null && STR_TAG_FAMILY.test(tag))) return value;
  if (tag === TAG_FLOAT || tag === "!float") {
    return rubyFloatCoercion(tokenize(value, datePermitted));
  }
  if (tag === TAG_BINARY || tag === "!binary") {
    return Buffer.from(value, "base64").toString("utf8");
  }
  return tokenize(value, datePermitted);
}

function mergePairs(pairs: Pair[]): Pair[] {
  const merged: Pair[] = [];
  for (const pair of pairs) {
    const key = pair.key;
    if (key instanceof Scalar && key.source === "<<" && key.tag !== TAG_STR) {
      if (pair.value instanceof YAMLMap) {
        merged.push(...mergePairs(pair.value.items));
      } else if (pair.value instanceof YAMLSeq) {
        const sources = pair.value.items.filter((item): item is YAMLMap => item instanceof YAMLMap);
        for (let index = sources.length - 1; index >= 0; index -= 1) {
          merged.push(...mergePairs(sources[index].items));
        }
      } else {
        merged.push(pair);
      }
    } else {
      merged.push(pair);
    }
  }
  return merged;
}

const PERMISSIVE_TIMESTAMP = {
  tag: "tag:yaml.org,2002:timestamp",
  resolve(source: string): string {
    return source;
  },
};

export interface PsychParseOptions {
  datePermitted: boolean;
}

export function psychParse(text: string, options: PsychParseOptions): unknown {
  const documents = parseAllDocuments(text, {
    uniqueKeys: false,
    logLevel: "silent",
    customTags: [PERMISSIVE_TIMESTAMP],
  });
  if (documents.length === 0) return null;
  const document: Document = documents[0];
  if (document.errors.length > 0) throw document.errors[0];
  visit(document, {
    Alias(_key, node) {
      throw new Error(`Unknown alias: ${node.source}`);
    },
    Map(_key, node) {
      node.items = mergePairs(node.items);
      return undefined;
    },
    Scalar(_key, node) {
      if (node.tag === null || node.tag === undefined) {
        if (node.type !== Scalar.PLAIN) return undefined;
        node.value = tokenize(node.source ?? "", options.datePermitted);
        return undefined;
      }
      const tag = typeof node.tag === "string" ? node.tag : null;
      node.value =
        tag === null
          ? node.value
          : resolveTaggedScalar(node.source ?? "", tag, options.datePermitted);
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
