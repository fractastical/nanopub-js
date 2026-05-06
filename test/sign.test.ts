import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateKeyPair,
  newNanopubScaffold,
  signNanopub,
  RDFS,
  raTrustyHash,
  SPACE_AC,
  NP_BASE,
} from "../src/index.js";

test("signNanopub produces a trusty URI and valid TriG", async () => {
  const kp = generateKeyPair();
  const s = newNanopubScaffold();
  s.triples.push(
    {
      subject: "http://example.org/cell",
      predicate: `${RDFS}label`,
      object: '"Bioelectric cell"',
      graph: s.assertG,
    },
    {
      subject: s.assertG,
      predicate: "http://www.w3.org/ns/prov#wasAttributedTo",
      object: "http://example.org/system",
      graph: s.provG,
    },
  );

  const np = await signNanopub(s.triples, s.preUri, kp);

  assert.match(np.trustyUri, /^https:\/\/w3id\.org\/np\/RA[A-Za-z0-9_-]{43}$/);
  assert.ok(np.trig.includes("@prefix"), "TriG should declare prefixes");
  assert.ok(np.trig.includes("Nanopublication"), "TriG should declare nanopub type");
  assert.ok(np.trig.includes("hasSignature"), "TriG should include the signature triple");
  assert.ok(np.trig.includes(np.trustyUri.replace(NP_BASE, "")), "trusty hash appears in TriG");
});

test("raTrustyHash is deterministic and order-insensitive", () => {
  const a = { subject: "http://a", predicate: "http://p", object: '"x"', graph: "http://g" };
  const b = { subject: "http://b", predicate: "http://p", object: '"y"', graph: "http://g" };
  const h1 = raTrustyHash([a, b], SPACE_AC);
  const h2 = raTrustyHash([b, a], SPACE_AC);
  assert.equal(h1, h2);
  assert.match(h1, /^RA[A-Za-z0-9_-]{43}$/);
});

test("two distinct nanopubs get distinct trusty URIs", async () => {
  const kp = generateKeyPair();

  const s1 = newNanopubScaffold();
  s1.triples.push({
    subject: "http://example.org/x",
    predicate: `${RDFS}label`,
    object: '"first"',
    graph: s1.assertG,
  });
  const s2 = newNanopubScaffold();
  s2.triples.push({
    subject: "http://example.org/x",
    predicate: `${RDFS}label`,
    object: '"second"',
    graph: s2.assertG,
  });

  const np1 = await signNanopub(s1.triples, s1.preUri, kp);
  const np2 = await signNanopub(s2.triples, s2.preUri, kp);

  assert.notEqual(np1.trustyUri, np2.trustyUri);
});
