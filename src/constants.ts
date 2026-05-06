// Standard RDF / nanopub vocabulary URIs
export const NP_BASE = "https://w3id.org/np/";
export const NPX     = "http://purl.org/nanopub/x/";
export const NP_NS   = "http://www.nanopub.org/nschema#";
export const RDF     = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
export const RDFS    = "http://www.w3.org/2000/01/rdf-schema#";
export const PROV    = "http://www.w3.org/ns/prov#";
export const DC      = "http://purl.org/dc/terms/";
export const XSD     = "http://www.w3.org/2001/XMLSchema#";
export const FOAF    = "http://xmlns.com/foaf/0.1/";

// Artifact-code placeholder used during nanopub construction (matches the Java
// trusty-uri library convention). Builders MUST pass `preUri = NP_BASE + " "`.
export const SPACE_AC = " ";

// Public nanopub registry endpoints
export const NANOPUB_SERVER = "https://registry.knowledgepixels.com";
export const TEST_SERVER    = "https://registry.test.knowledgepixels.com";
