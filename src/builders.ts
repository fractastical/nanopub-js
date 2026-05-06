// Generic skeleton builders. These produce the four-graph nanopub scaffold
// with the standard head triples already in place, so callers only need to
// push their domain-specific assertion/provenance/pubinfo triples.

import { NP_BASE, NP_NS, RDF, SPACE_AC } from "./constants.js";
import type { NpTriple } from "./types.js";

export interface NanopubScaffold {
  /** Placeholder nanopub URI (`NP_BASE + " "`). */
  preUri: string;
  /** Head graph URI (`preUri + "/"`). */
  headG: string;
  /** Assertion graph URI. */
  assertG: string;
  /** Provenance graph URI. */
  provG: string;
  /** Pubinfo graph URI. */
  pubG: string;
  /** The four standard head-graph triples declaring this is a nanopublication. */
  triples: NpTriple[];
}

/**
 * Build the empty four-graph scaffold for a fresh nanopub. Push your own
 * triples into `result.triples` (with the appropriate `graph` field set to
 * `assertG`, `provG`, or `pubG`) before calling `signNanopub`.
 */
export function newNanopubScaffold(): NanopubScaffold {
  const preUri  = NP_BASE + SPACE_AC;
  const headG   = `${preUri}/`;
  const assertG = `${preUri}/assertion`;
  const provG   = `${preUri}/provenance`;
  const pubG    = `${preUri}/pubinfo`;

  const triples: NpTriple[] = [
    { subject: preUri, predicate: `${RDF}type`,                 object: `${NP_NS}Nanopublication`, graph: headG },
    { subject: preUri, predicate: `${NP_NS}hasAssertion`,       object: assertG,                   graph: headG },
    { subject: preUri, predicate: `${NP_NS}hasProvenance`,      object: provG,                     graph: headG },
    { subject: preUri, predicate: `${NP_NS}hasPublicationInfo`, object: pubG,                      graph: headG },
  ];

  return { preUri, headG, assertG, provG, pubG, triples };
}
