import { RDF, RDFS, XSD, NP_NS, NPX, PROV, DC, FOAF } from "./constants.js";
import type { NpTriple } from "./types.js";

/**
 * Encode a value as an N-Quads term.
 * Strings starting with `"` are literals (already formatted), everything else
 * is treated as a URI and wrapped in angle brackets. Datatype URIs inside
 * literals are auto-wrapped as well.
 */
export function nqTerm(v: string): string {
  if (v.startsWith('"')) {
    return v.replace(/\^\^([^"<\s]+)$/, (_, dt) => `^^<${dt}>`);
  }
  if (v.startsWith("_:")) return v;
  return `<${v}>`;
}

/** Serialize a quad set as N-Quads (one quad per line). */
export function toNQuads(triples: NpTriple[]): string {
  return triples
    .map((t) => `${nqTerm(t.subject)} ${nqTerm(t.predicate)} ${nqTerm(t.object)} ${nqTerm(t.graph)} .`)
    .join("\n");
}

/**
 * Serialize a finalized (post-signing) nanopub as a TriG document.
 * Groups triples by named graph; emits the four standard nanopub graphs
 * (head, assertion, provenance, pubinfo) in canonical order; emits any
 * additional graphs after.
 */
export function toTriG(triples: NpTriple[], trustyUri: string): string {
  const prefixMap: [string, string][] = [
    ["rdf",  RDF],
    ["rdfs", RDFS],
    ["xsd",  XSD],
    ["np",   NP_NS],
    ["npx",  NPX],
    ["prov", PROV],
    ["dc",   DC],
    ["foaf", FOAF],
    ["this", trustyUri],
    ["sub",  trustyUri + "/"],
  ];

  const prefixLines = prefixMap.map(([p, u]) => `@prefix ${p}: <${u}> .`).join("\n");

  const byGraph = new Map<string, NpTriple[]>();
  for (const t of triples) {
    if (!byGraph.has(t.graph)) byGraph.set(t.graph, []);
    byGraph.get(t.graph)!.push(t);
  }

  const order = [
    trustyUri + "/",
    trustyUri + "/assertion",
    trustyUri + "/provenance",
    trustyUri + "/pubinfo",
  ];
  const ordered: Array<[string, NpTriple[]]> = [];
  for (const g of order) {
    if (byGraph.has(g)) {
      ordered.push([g, byGraph.get(g)!]);
      byGraph.delete(g);
    }
  }
  for (const [g, ts] of byGraph) ordered.push([g, ts]);

  const blocks = ordered.map(([g, ts]) => {
    const lines = ts.map((t) =>
      `    ${nqTerm(t.subject)} ${nqTerm(t.predicate)} ${nqTerm(t.object)} .`,
    );
    return `<${g}> {\n${lines.join("\n")}\n}`;
  });

  return prefixLines + "\n\n" + blocks.join("\n\n") + "\n";
}
