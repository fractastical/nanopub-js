// RDF parsing utilities backed by N3.js. Parses TriG, Turtle, N-Triples, and
// JSON-LD into a uniform `{ triples, namespaces, format }` shape.

import { Parser, Writer, DataFactory } from "n3";
const { namedNode, literal, defaultGraph, quad } = DataFactory;

export interface TripleData {
  subject: string;
  predicate: string;
  object: string;
  graph?: string;
}

export interface ParsedRDF {
  triples: TripleData[];
  namespaces: Record<string, string>;
  format: "TriG" | "Turtle" | "JSON-LD" | "N-Triples";
}

export class RDFParser {
  static async parseTriG(trigData: string): Promise<ParsedRDF> {
    return this.parseN3Format(trigData, "TriG", "application/trig");
  }

  static async parseTurtle(turtleData: string): Promise<ParsedRDF> {
    return this.parseN3Format(turtleData, "Turtle", "text/turtle");
  }

  static async parseNTriples(ntriplesData: string): Promise<ParsedRDF> {
    return this.parseN3Format(ntriplesData, "N-Triples", "application/n-triples");
  }

  private static async parseN3Format(
    data: string,
    formatName: "TriG" | "Turtle" | "N-Triples",
    mimeType: string,
  ): Promise<ParsedRDF> {
    return new Promise((resolve, reject) => {
      const parser = new Parser({ format: mimeType });
      const triples: TripleData[] = [];
      const namespaces: Record<string, string> = {};

      try {
        const quads = parser.parse(data);

        for (const [prefix, uri] of Object.entries((parser as any)._prefixes || {})) {
          const uriValue = (uri as any).id || (uri as any).value || String(uri);
          namespaces[prefix] = uriValue;
        }

        for (const q of quads) {
          triples.push({
            subject: q.subject.value,
            predicate: q.predicate.value,
            object: q.object.value,
            graph: q.graph.value !== "" ? q.graph.value : undefined,
          });
        }

        resolve({ triples, namespaces, format: formatName });
      } catch (error) {
        reject(new Error(`Failed to parse ${formatName}: ${error}`));
      }
    });
  }

  static async parseJSONLD(jsonldData: string): Promise<ParsedRDF> {
    try {
      const data = JSON.parse(jsonldData);
      const triples: TripleData[] = [];
      const namespaces: Record<string, string> = {};

      if (data["@context"] && typeof data["@context"] === "object") {
        for (const [key, value] of Object.entries(data["@context"])) {
          if (typeof value === "string") namespaces[key] = value;
        }
      }

      this.extractTriplesFromJSONLD(data, triples, "");
      return { triples, namespaces, format: "JSON-LD" };
    } catch (error) {
      throw new Error(`Failed to parse JSON-LD: ${error}`);
    }
  }

  private static extractTriplesFromJSONLD(
    obj: any,
    triples: TripleData[],
    subject: string,
  ): void {
    if (typeof obj !== "object" || obj === null) return;

    if (Array.isArray(obj)) {
      obj.forEach((item) => this.extractTriplesFromJSONLD(item, triples, subject));
      return;
    }

    const currentSubject =
      obj["@id"] || subject || `_:blank_${Math.random().toString(36).substr(2, 9)}`;

    Object.entries(obj).forEach(([key, value]) => {
      if (key.startsWith("@")) return;

      if (typeof value === "object" && value !== null) {
        const valueObj = value as any;
        if (valueObj["@id"]) {
          triples.push({ subject: currentSubject, predicate: key, object: valueObj["@id"] });
        } else if (valueObj["@value"]) {
          triples.push({ subject: currentSubject, predicate: key, object: valueObj["@value"] });
        } else if (!Array.isArray(value)) {
          const blankNode = `_:blank_${Math.random().toString(36).substr(2, 9)}`;
          triples.push({ subject: currentSubject, predicate: key, object: blankNode });
          this.extractTriplesFromJSONLD(value, triples, blankNode);
        }
      } else {
        triples.push({ subject: currentSubject, predicate: key, object: String(value) });
      }
    });
  }

  /** Generate a TriG document from a flat triple list and prefix map. */
  static async generateTriG(
    triples: TripleData[],
    namespaces: Record<string, string>,
  ): Promise<string> {
    const writer = new Writer({ format: "TriG", prefixes: namespaces });

    for (const triple of triples) {
      const subj = namedNode(triple.subject);
      const pred = namedNode(triple.predicate);
      const obj = triple.object.startsWith("http")
        ? namedNode(triple.object)
        : literal(triple.object);
      const graph = triple.graph ? namedNode(triple.graph) : defaultGraph();
      writer.addQuad(quad(subj, pred, obj, graph));
    }

    return new Promise((resolve, reject) => {
      writer.end((error: Error | null, result: string) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
  }
}
