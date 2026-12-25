import { issueTicket, playback } from "../../../server/playback";
import { extractPreview } from "../../../server/preview";

export const runtime = "nodejs";
let pending = 0;
export async function POST(request: Request) {
  const headers = request.headers;
  const origin = headers.get("origin");
  if (
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== headers.get("host") ||
    headers.get("sec-fetch-site") !== "same-origin" ||
    headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  const length = Number(headers.get("content-length"));
  if (!length || length > 8192) return new Response(null, { status: 413 });
  if (pending >= 4) return new Response(null, { status: 429 });
  pending++;
  try {
    const { url, video } = await request.json();
    if (typeof url !== "string") return new Response(null, { status: 400 });
    return Response.json(
      video === true ? { src: issueTicket(url) } : await extractPreview(url),
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return new Response(null, { status: 422 });
  } finally {
    pending--;
  }
}

export function GET(request: Request) {
  return playback(request);
}
