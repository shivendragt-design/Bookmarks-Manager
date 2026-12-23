import { Resolver } from "node:dns/promises";
import { request as http } from "node:http";
import { request as https } from "node:https";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { Parser } from "htmlparser2";
import sharp from "sharp";

export function publicTarget(url: URL) {
  const host = url.hostname;
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.port ||
    url.username ||
    url.password ||
    url.href.length > 4096 ||
    !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host) ||
    isIP(host) ||
    /\.(localhost|local|internal|home|lan|onion)$/.test(host)
  )
    throw Error("Unsupported destination");
  return host;
}

export function selectAddress(addresses: string[]) {
  if (
    !addresses.length ||
    addresses.some(
      (value) =>
        isIP(value) !== 4 ||
        ipaddr.parse(value).range() !== "unicast" ||
        value === "168.63.129.16",
    )
  )
    throw Error("Unavailable address");
  return addresses[0];
}

async function resolve(host: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const resolver = new Resolver({ timeout: 1500, tries: 2 });
  const cancel = () => resolver.cancel();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    return selectAddress(await resolver.resolve4(host + "."));
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}
type Resource = { mime: string; bytes: Buffer } | { location: string };
const raster = /^image\/(jpeg|webp|png|gif|avif)$/;
async function download(url: URL, signal: AbortSignal): Promise<Resource> {
  const host = url.hostname;
  const address = await resolve(host, signal);
  // Connect to the exact vetted address. Preserve the original host for TLS and HTTP.
  const secure = url.protocol === "https:";
  return new Promise((accept, reject) => {
    const req = (secure ? https : http)(
      {
        hostname: address,
        servername: host,
        agent: false,
        signal,
        path: url.pathname + url.search,
        headers: {
          Host: host,
          Accept: "text/html,image/*",
          "Accept-Encoding": "identity",
          "User-Agent": "BookmarkPreview/1.0",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        if ([301, 302, 303, 307, 308].includes(status) && location) {
          accept({ location });
          res.destroy();
          return;
        }
        const mime =
          res.headers["content-type"]?.split(";")[0].trim().toLowerCase() ?? "";
        const html = mime === "text/html";
        if (
          status !== 200 ||
          (!html && !raster.test(mime)) ||
          (res.headers["content-encoding"] ?? "identity") !== "identity"
        ) {
          reject(Error("Unavailable resource"));
          res.destroy();
          return;
        }
        const limit = html ? 256 * 1024 : 4 * 1024 * 1024;
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          chunks.push(chunk.subarray(0, limit - size));
          size += chunk.length;
          if (size >= limit) {
            if (html) accept({ mime, bytes: Buffer.concat(chunks) });
            else reject(Error("Image too large"));
            res.destroy();
          }
        });
        res.on("error", reject);
        res.on("end", () => accept({ mime, bytes: Buffer.concat(chunks) }));
      },
    );
    req.on("error", reject);
    req.end();
  });
}

function metadata(bytes: Buffer) {
  const tags = new Map<string, string>();
  let title = "",
    inside = false;
  const parser = new Parser({
    onopentag(name, attrs) {
      if (name === "body") parser.pause();
      inside = name === "title";
      if (name !== "meta" || !attrs.content) return;
      const key = (attrs.property || attrs.name || "").toLowerCase();
      if (key && !tags.has(key)) tags.set(key, attrs.content);
    },
    onclosetag(name) {
      if (name === "title") inside = false;
    },
    ontext(value) {
      if (inside) title += value;
    },
  });
  parser.end(bytes.toString());
  const first = (...keys: string[]) =>
    keys.map((k) => tags.get(k)?.trim()).find(Boolean) || "";
  const clean = (text: string, max = 180) =>
    text.replace(/\s+/g, " ").trim().slice(0, max);
  return {
    title: clean(first("og:title", "twitter:title") || title),
    description: clean(
      first("og:description", "twitter:description", "description"),
      500,
    ),
    author: clean(first("author", "twitter:creator", "article:author")),
    site: clean(first("og:site_name", "twitter:site")),
    cover: first(
      "og:image:secure_url",
      "og:image",
      "og:image:url",
      "twitter:image",
      "twitter:image:src",
    ),
  };
}

async function thumbnail(bytes: Buffer) {
  const pipeline = sharp(bytes, { limitInputPixels: 20_000_000 });
  const { format } = await pipeline.metadata();
  if (!format || !["jpeg", "png", "webp", "gif", "heif"].includes(format))
    throw Error("Unsupported format");
  const { data, info } = await pipeline
    .autoOrient()
    .resize(960, 960, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .timeout({ seconds: 3 })
    .toBuffer({ resolveWithObject: true });
  return {
    src: "data:image/webp;base64," + data.toString("base64"),
    width: info.width,
    height: info.height,
  };
}

export async function extractPreview(href: string, read = download) {
  const signal = AbortSignal.timeout(8000);
  async function load(url: URL) {
    for (let i = 0; i <= 3; i++) {
      publicTarget(url);
      const result = await read(url, signal);
      if ("bytes" in result) return { ...result, url };
      url = new URL(result.location, url);
    }
    throw Error("Too many redirects");
  }
  const page = await load(new URL(href));
  if (raster.test(page.mime)) return { image: await thumbnail(page.bytes) };
  const { cover, ...fields } = metadata(page.bytes);
  if (cover) {
    try {
      const asset = await load(new URL(cover, page.url));
      if (raster.test(asset.mime))
        return { ...fields, image: await thumbnail(asset.bytes) };
    } catch {
      /* Keep usable text when a cover is inaccessible. */
    }
  }
  if (!Object.values(fields).some(Boolean)) throw Error("No metadata");
  return fields;
}
