// Trusty URI (RA algorithm) — faithful TypeScript port of the Java
// trusty-uri-java `RdfHasher` plus the nanopub-py graph-naming convention.
//
// Reference behaviour:
//   IRI       → "iri_string\n"  (no angle brackets)
//   Literal   → "^datatype value\n"  or  "@lang value\n"
//   escaping  → only `\` → `\\` and newline → `\n`
//   sort key  → graph + subject + predicate + object (using the formatted strings)
//   hash      → SHA-256 over (graph,subject,predicate,object) for each unique triple
//   artifact  → during construction, the artifact code is " " (a single space)
//               and is replaced with the final hash in URIs at the end.
import crypto from "node:crypto";
import { XSD, SPACE_AC } from "./constants.js";
import type { NpTriple } from "./types.js";
import { parseLit } from "./literal.js";

/** Java trusty-uri escaping: only `\` → `\\` and newline → `\n`. */
function raEsc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n");
}

/**
 * Java-style `valueToString`: convert one component of an `NpTriple` to its
 * hash-input string form. The artifact code `ac` is replaced with a single
 * space `" "` everywhere it appears in URIs — this is what makes the hash
 * insensitive to the placeholder used during construction.
 */
function raVTS(v: string | null, ac: string): string {
  if (!v) return "\n";
  if (v.startsWith('"')) {
    const { rawValue, datatype, lang } = parseLit(v);
    if (lang) return "@" + lang.toLowerCase() + " " + raEsc(rawValue) + "\n";
    const dt = (datatype ?? `${XSD}string`).split(ac).join(SPACE_AC);
    return "^" + dt + " " + raEsc(rawValue) + "\n";
  }
  return v.split(ac).join(SPACE_AC) + "\n";
}

/** Concatenated sort key for an entire quad. */
function raSortKey(t: NpTriple, ac: string): string {
  return raVTS(t.graph, ac) + raVTS(t.subject, ac) + raVTS(t.predicate, ac) + raVTS(t.object, ac);
}

/**
 * Compute the trusty hash (RA artifact code) over a set of quads.
 *
 * @param triples - the quads to hash; for nanopub signing this includes the
 *   four nanopub graphs PLUS the three signature-prep triples PLUS the
 *   computed `hasSignature` triple.
 * @param ac      - artifact code to treat as the placeholder; pass `" "`
 *   (SPACE_AC) when constructing a fresh nanopub.
 * @returns       `RA` + base64url-encoded SHA-256 (no padding).
 */
export function raTrustyHash(triples: NpTriple[], ac: string = SPACE_AC): string {
  const sorted = [...triples].sort((a, b) => {
    const ka = raSortKey(a, ac), kb = raSortKey(b, ac);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  const md = crypto.createHash("sha256");
  let prev: string | null = null;
  for (const t of sorted) {
    const k = raSortKey(t, ac);
    if (k !== prev) {
      md.update(raVTS(t.graph,     ac), "utf8");
      md.update(raVTS(t.subject,   ac), "utf8");
      md.update(raVTS(t.predicate, ac), "utf8");
      md.update(raVTS(t.object,    ac), "utf8");
      prev = k;
    }
  }
  const b = md.digest();
  return "RA" + b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/**
 * RSA-SHA256 signature over the same normalized byte stream that
 * `raTrustyHash` would consume. Used internally by `signNanopub`.
 */
export function raRsaSign(triples: NpTriple[], ac: string, privateKeyPem: string): string {
  const sorted = [...triples].sort((a, b) => {
    const ka = raSortKey(a, ac), kb = raSortKey(b, ac);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  const sign = crypto.createSign("RSA-SHA256");
  let prev: string | null = null;
  for (const t of sorted) {
    const k = raSortKey(t, ac);
    if (k !== prev) {
      sign.update(raVTS(t.graph,     ac), "utf8");
      sign.update(raVTS(t.subject,   ac), "utf8");
      sign.update(raVTS(t.predicate, ac), "utf8");
      sign.update(raVTS(t.object,    ac), "utf8");
      prev = k;
    }
  }
  return sign.sign(privateKeyPem, "base64");
}
