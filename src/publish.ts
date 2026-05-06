import { NANOPUB_SERVER, TEST_SERVER } from "./constants.js";

export interface PublishResult {
  success: boolean;
  /** `Location` header from the server when publishing succeeds. */
  location?: string;
  error?: string;
}

/**
 * Submit a finalized nanopub TriG document to a nanopub registry.
 *
 * @param trig          finalized TriG (output of `signNanopub`)
 * @param useTestServer if true, posts to the public test registry instead of
 *                      the production registry.knowledgepixels.com
 */
export async function publishNanopub(
  trig: string,
  useTestServer = false,
): Promise<PublishResult> {
  const server = useTestServer ? TEST_SERVER : NANOPUB_SERVER;
  try {
    const resp = await fetch(`${server}/api/nanopubs`, {
      method: "POST",
      headers: { "Content-Type": "application/trig" },
      body: trig,
    });

    if (resp.ok || resp.status === 201) {
      const location = resp.headers.get("Location") ?? undefined;
      return { success: true, location };
    }

    const body = await resp.text();
    return { success: false, error: `HTTP ${resp.status}: ${body.slice(0, 300)}` };
  } catch (err: any) {
    return { success: false, error: err?.message ?? String(err) };
  }
}
