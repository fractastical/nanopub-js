# nanopub-ts

Pure TypeScript / Node.js implementation of the [nanopublication](https://nanopub.net) **trusty URI (RA) algorithm** and **RSA-SHA256 signing**.

Generates cryptographically sealed, standards-compliant nanopubs with valid `purl.org` / `w3id.org` trusty URIs, ready for submission to the public nanopub network — without needing the Java toolchain.

The hash and signing algorithm is a faithful port of [`RdfHasher.java`](https://github.com/trustyuri/trustyuri-java) plus the `nanopub-py` graph-naming convention. Output validates with the official Java `np check` tool (`1 trusty with signature`).

## Install

```bash
npm install nanopub-ts
```

Requires Node.js ≥ 18 (uses the built-in `node:crypto` and global `fetch`).

## Quick start

```ts
import {
  generateKeyPair,
  newNanopubScaffold,
  signNanopub,
  publishNanopub,
  RDFS,
  PROV,
} from "nanopub-ts";

const keyPair = generateKeyPair();           // RSA-2048

const s = newNanopubScaffold();              // empty 4-graph nanopub
s.triples.push(
  // assertion
  { subject: "http://example.org/cell", predicate: `${RDFS}label`,
    object: '"Bioelectric cell"', graph: s.assertG },
  // provenance
  { subject: s.assertG, predicate: `${PROV}wasAttributedTo`,
    object: "http://example.org/system", graph: s.provG },
);

const np = await signNanopub(s.triples, s.preUri, keyPair);

console.log(np.trustyUri);  // → https://w3id.org/np/RA<base64url-hash>
console.log(np.trig);       // → signed TriG document

await publishNanopub(np.trig);            // POST to the public registry
// or:
await publishNanopub(np.trig, true);      // POST to the test registry
```

## Persistent keys

Bring your own storage backend by implementing `KeyStore`:

```ts
import { KeyStore, getOrCreateKeyPair, NpKeyPair } from "nanopub-ts";

class FileKeyStore implements KeyStore {
  constructor(private path: string) {}
  async load() { /* read JSON from disk */ }
  async save(kp: NpKeyPair) { /* write JSON to disk */ }
}

const kp = await getOrCreateKeyPair(new FileKeyStore("./keys.json"));
```

A `MemoryKeyStore` is included for tests.

## API surface

| Export | Purpose |
|---|---|
| `signNanopub(triples, preUri, keyPair)` | Sign + compute trusty URI + serialize TriG |
| `newNanopubScaffold()` | Build the empty 4-graph nanopub scaffold |
| `generateKeyPair()` / `publicKeyDerBase64()` | RSA-2048 key utilities |
| `KeyStore`, `MemoryKeyStore`, `getOrCreateKeyPair()` | Pluggable key persistence |
| `raTrustyHash(triples, ac?)` | Standalone trusty-hash computation |
| `raRsaSign(triples, ac, privateKeyPem)` | Standalone RSA-SHA256 over the same byte stream |
| `toTriG(triples, trustyUri)` / `toNQuads(triples)` | Serialization |
| `escapeLit`, `parseLit`, `typedLiteral`, `langLiteral`, `plainLiteral` | Literal helpers |
| `publishNanopub(trig, useTestServer?)` | POST to the registry |
| `RDFParser` | TriG / Turtle / N-Triples / JSON-LD → `{ triples, namespaces }` |
| `classifyEntity`, `shouldImportAsConcept` | Filter PROV/RDFS plumbing from concept lists |
| Constants: `NP_BASE`, `NPX`, `NP_NS`, `RDF`, `RDFS`, `XSD`, `PROV`, `DC`, `FOAF`, `SPACE_AC` | Standard vocabulary URIs |

## Internal triple format

Each `NpTriple` is a quad `{ subject, predicate, object, graph }`. Subjects, predicates, graphs, and URI objects are bare URIs (no angle brackets). Literal objects are quoted strings:

```
"plain string"
"value"@en
"value"^^http://www.w3.org/2001/XMLSchema#double
```

Use `escapeLit(s)` (or the convenience helpers) to escape backslashes and quotes inside literal values.

## How the algorithm works (one screenful)

1. Build the four nanopub graphs (head, assertion, provenance, pubinfo) using the placeholder URI `https://w3id.org/np/ ` (trailing single space).
2. Add three signature-prep triples: `npx:hasAlgorithm "RSA"`, `npx:hasPublicKey "<DER-base64>"`, `npx:hasSignatureTarget <preUri>`.
3. RSA-SHA256-sign the normalized stream of (content + sig-prep) triples — only `hasSignature` itself is excluded from signing.
4. Append the `npx:hasSignature "<sig>"` triple.
5. SHA-256 the normalized stream of all triples (content + 4 sig triples). Encode as `RA` + base64url. This is the trusty artifact code.
6. Replace the `" "` placeholder with the artifact code in every URI. Done.

The "normalized stream" is: sort quads by `(graph, subject, predicate, object)` formatted-string key; for each unique quad, hash the four components in order, where IRIs become `iri\n` and literals become `^datatype value\n` (or `@lang value\n`), with only `\` and newline escaped.

## License

MIT — see [LICENSE](./LICENSE).
