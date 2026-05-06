import { XSD } from "./constants.js";

/**
 * Escape a string for inclusion inside a quoted literal.
 * Mirrors the SPARQL/Turtle string escape rules used by the project.
 */
export function escapeLit(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r");
}

/** Parsed components of a literal in the internal `"value"^^datatype` / `"value"@lang` format. */
export interface ParsedLiteral {
  rawValue: string;
  datatype?: string;
  lang?: string;
}

/** Parse our internal literal format. Returns `{ rawValue }` if `v` is not a literal. */
export function parseLit(v: string): ParsedLiteral {
  const m = v.match(/^"((?:[^"\\]|\\.)*)"(.*)$/);
  if (!m) return { rawValue: v };
  const raw = m[1]
    .replace(/\\\\/g, "\x01")
    .replace(/\\"/g, '"')
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\x01/g, "\\");
  const suffix = m[2];
  if (suffix.startsWith("@")) return { rawValue: raw, lang: suffix.slice(1) };
  if (suffix.startsWith("^^")) {
    let dt = suffix.slice(2);
    if (dt.startsWith("<") && dt.endsWith(">")) dt = dt.slice(1, -1);
    return { rawValue: raw, datatype: dt };
  }
  return { rawValue: raw };
}

/** Convenience: build a typed literal in the internal format. */
export function typedLiteral(value: string, datatype: string = `${XSD}string`): string {
  return `"${escapeLit(value)}"^^${datatype}`;
}

/** Convenience: build a language-tagged literal. */
export function langLiteral(value: string, lang: string): string {
  return `"${escapeLit(value)}"@${lang.toLowerCase()}`;
}

/** Convenience: build a plain (xsd:string) literal. */
export function plainLiteral(value: string): string {
  return `"${escapeLit(value)}"`;
}
