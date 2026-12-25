import { Readable } from "node:stream";
import { randomUUID } from "node:crypto";
import { openPublic, publicTarget } from "./public-http.ts";

// Short-lived handles keep signed source URLs out of server access logs.
const tickets = new Map<string, { url: URL; expires: number }>();
export function issueTicket(href: string) {
  const url = new URL(href);
  publicTarget(url);
  const now = Date.now();
  for (const [id, ticket] of tickets)
    if (ticket.expires <= now || tickets.size >= 256) tickets.delete(id);
  const id = randomUUID();
  tickets.set(id, { url, expires: now + 60 * 60 * 1000 });
  return "/api/preview?play=" + id;
}

let active = 0;
export async function playback(request: Request, open = openPublic) {
  if (
    request.headers.get("sec-fetch-site") !== "same-origin" ||
    request.headers.get("sec-fetch-dest") !== "video"
  )
    return new Response(null, { status: 403 });
  const ticket = tickets.get(
    new URL(request.url).searchParams.get("play") ?? "",
  );
  if (!ticket || ticket.expires <= Date.now())
    return new Response(null, { status: 410 });
  const range = request.headers.get("range") ?? undefined;
  if (range && !/^bytes=\d{1,15}-\d{0,15}$/.test(range))
    return new Response(null, { status: 416 });
  if (active >= 8) return new Response(null, { status: 429 });
  active++;
  let handedOff = false;
  try {
    let url = ticket.url;
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(120000),
    ]);
    for (let i = 0; i <= 3; i++) {
      publicTarget(url);
      const res = await open(url, signal, "video/mp4,video/webm", range);
      const status = res.statusCode ?? 0;
      if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
        res.destroy();
        url = new URL(res.headers.location, url);
        continue;
      }
      const type = res.headers["content-type"]
        ?.split(";")[0]
        .trim()
        .toLowerCase();
      const size = Number(res.headers["content-length"]);
      if (
        !type ||
        !/^video\/(mp4|webm)$/.test(type) ||
        ![200, 206].includes(status) ||
        !Number.isSafeInteger(size) ||
        size <= 0 ||
        size > 512 * 1024 * 1024 ||
        (res.headers["content-encoding"] ?? "identity") !== "identity"
      ) {
        res.destroy();
        break;
      }
      const headers = new Headers({
        "Content-Type": type,
        "Content-Length": String(size),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Content-Security-Policy": "default-src 'none'",
      });
      if (status === 206) {
        const part = res.headers["content-range"];
        if (!part || !/^bytes \d+-\d+\/\d+$/.test(part)) {
          res.destroy();
          break;
        }
        headers.set("Content-Range", part);
      }
      if (status === 206 || res.headers["accept-ranges"] === "bytes")
        headers.set("Accept-Ranges", "bytes");
      res.once("close", () => {
        active--;
      });
      handedOff = true;
      return new Response(Readable.toWeb(res) as ReadableStream, {
        status,
        headers,
      });
    }
  } catch {
    /* Never expose source URLs or transport errors. */
  } finally {
    if (!handedOff) active--;
  }
  return new Response(null, { status: 502 });
}
