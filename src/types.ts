/** A single quad (triple plus named graph) in the internal nanopub-js representation. */
export interface NpTriple {
  /** URI string (no angle brackets), blank node id (`_:foo`), or quoted literal. */
  subject: string;
  /** URI string. */
  predicate: string;
  /**
   * URI string, blank node id, or a quoted literal in the format:
   *   "value"            (plain string)
   *   "value"@lang       (language-tagged)
   *   "value"^^datatype  (typed; datatype is a bare URI without angle brackets)
   * Backslash and double-quote in the value must be escaped (use `escapeLit`).
   */
  object: string;
  /** Named graph URI. */
  graph: string;
}

/** PEM-encoded RSA-2048 key pair used for signing nanopubs. */
export interface NpKeyPair {
  privateKeyPem: string;
  publicKeyPem: string;
}

/** Result of `signNanopub`. */
export interface SignedNanopub {
  /** Final trusty URI (NP_BASE + "RA<base64url-hash>"). */
  trustyUri: string;
  /** Pretty-printed TriG document. */
  trig: string;
  /** N-Quads serialization (one quad per line). */
  nquads: string;
}
