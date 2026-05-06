// RDF entity classification utility. Filters out metadata / infrastructure
// types from knowledge-graph visualization, so PROV/RDFS/OWL plumbing nodes
// don't drown out actual domain concepts.

export interface EntityClassification {
  /** True if this should be a visible concept in the graph. */
  isDomainConcept: boolean;
  category: "domain" | "metadata" | "infrastructure";
  reason?: string;
}

export interface EntityInfo {
  uri: string;
  types: string[];
  predicates: string[];
}

/** Type-name patterns that mark infrastructure nodes (always filtered). */
const METADATA_TYPE_PATTERNS = [
  "SoftwareAgent",
];

export function classifyEntity(entity: EntityInfo): EntityClassification {
  for (const type of entity.types) {
    const typeName = type.split("#").pop()?.split("/").pop() || type;
    if (METADATA_TYPE_PATTERNS.some((p) => typeName.includes(p))) {
      return {
        isDomainConcept: false,
        category: "infrastructure",
        reason: `Infrastructure type: ${typeName}`,
      };
    }
  }
  return { isDomainConcept: true, category: "domain", reason: "Domain concept (not blocked)" };
}

export function shouldImportAsConcept(entity: EntityInfo): boolean {
  return classifyEntity(entity).isDomainConcept;
}
