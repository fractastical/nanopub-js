import { NP_BASE, NPX, SPACE_AC } from "./constants.js";
import type { NpTriple, NpKeyPair, SignedNanopub } from "./types.js";
import { raTrustyHash, raRsaSign } from "./trusty.js";
import { publicKeyDerBase64 } from "./keys.js";
import { toNQuads, toTriG } from "./serialize.js";

/**
 * Sign and finalize a nanopub using the Java trusty-uri RA algorithm.
 *
 * The `triples` argument is the raw nanopub content (head + assertion +
 * provenance + pubinfo) constructed with the placeholder `preUri = NP_BASE + " "`.
 * This function:
 *
 *   1. Adds the three signature-prep triples (`hasAlgorithm`, `hasPublicKey`,
 *      `hasSignatureTarget`).
 *   2. RSA-SHA256-signs the content + sig-prep triples (only `hasSignature`
 *      itself is excluded — matching Java `NanopubSignatureElement`).
 *   3. Adds the `hasSignature` triple.
 *   4. Computes the trusty hash over ALL triples.
 *   5. Replaces the `" "` placeholder with the final hash in every URI.
 *
 * @returns the finalized trusty URI, TriG document, and N-Quads string.
 */
export async function signNanopub(
  triples: NpTriple[],
  preUri: string,
  keyPair: NpKeyPair,
): Promise<SignedNanopub> {
  const pubUri = `${preUri}/pubinfo`;
  const pubKeyDer = publicKeyDerBase64(keyPair.publicKeyPem);
  const sigNode = `${preUri}/sig`;

  const sigPrepTriples: NpTriple[] = [
    { subject: sigNode, predicate: `${NPX}hasAlgorithm`,       object: '"RSA"',          graph: pubUri },
    { subject: sigNode, predicate: `${NPX}hasPublicKey`,       object: `"${pubKeyDer}"`, graph: pubUri },
    { subject: sigNode, predicate: `${NPX}hasSignatureTarget`, object: preUri,           graph: pubUri },
  ];

  const contentToSign = [...triples, ...sigPrepTriples];
  const signature = raRsaSign(contentToSign, SPACE_AC, keyPair.privateKeyPem);

  const sigTriple: NpTriple = {
    subject: sigNode,
    predicate: `${NPX}hasSignature`,
    object: `"${signature}"`,
    graph: pubUri,
  };
  const allTriples = [...contentToSign, sigTriple];

  const hash = raTrustyHash(allTriples, SPACE_AC);
  const trustyUri = NP_BASE + hash;

  const finalTriples = replaceUri(allTriples, preUri, trustyUri);

  return {
    trustyUri,
    trig: toTriG(finalTriples, trustyUri),
    nquads: toNQuads(finalTriples),
  };
}

/** Substitute the placeholder `from` URI with the final `to` URI everywhere. */
function replaceUri(triples: NpTriple[], from: string, to: string): NpTriple[] {
  const sub = (s: string): string => {
    if (s === from) return to;
    if (s.startsWith(from + "/")) return to + "/" + s.slice(from.length + 1);
    return s;
  };
  return triples.map((t) => ({
    subject:   sub(t.subject),
    predicate: t.predicate,
    object:    t.object.startsWith('"') ? t.object : sub(t.object),
    graph:     sub(t.graph),
  }));
}
