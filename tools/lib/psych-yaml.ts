// Psych safe_load-compatible YAML parsing for the lint and discovery tools.
// The yaml package follows YAML 1.2 core semantics; Ruby's Psych follows 1.1
// semantics. This module replicates the observable Psych behaviors the tools
// depend on: YAML 1.1 booleans (yes/no/on/off), timestamp rejection, optional
// Date admission, and alias rejection.

import { parseDocument, visit, Scalar, type Document } from "yaml";

const PSYCH_TIME =
  /^-?\d{4}-\d{1,2}-\d{1,2}(?:[Tt]|\s+)\d{1,2}:\d\d:\d\d(?:\.\d*)?(?:\s*(?:Z|[-+]\d{1,2}:?(?:\d\d)?))?$/;
const PSYCH_DATE = /^\d{4}-(?:1[012]|0\d|\d)-(?:[12]\d|3[01]|0\d|\d)$/;
const PSYCH_TRUE = /^(?:yes|true|on)$/i;
const PSYCH_FALSE = /^(?:no|false|off)$/i;

const internedDates = new Map<string, PsychDate>();

class PsychDate {
  readonly iso: string;

  constructor(iso: string) {
    this.iso = iso;
  }

  toString(): string {
    return this.iso;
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
      if (node.type !== Scalar.PLAIN || typeof node.value !== "string") return undefined;
      const value = node.value;
      if (PSYCH_TIME.test(value)) throw new Error("Tried to load unspecified class: Time");
      if (PSYCH_DATE.test(value)) {
        if (!options.datePermitted) throw new Error("Tried to load unspecified class: Date");
        node.value = psychDate(value);
        return undefined;
      }
      if (PSYCH_TRUE.test(value)) node.value = true;
      else if (PSYCH_FALSE.test(value)) node.value = false;
      return undefined;
    },
  });
  return document.toJS();
}
