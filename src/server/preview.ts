import {
  socialMedia,
  socialPage,
  platformAPI,
  platformDetails,
  embeddedImages,
} from "./platform.ts";
import { snapshot } from "./snapshot.ts";
import { openPublic, publicTarget } from "./public-http.ts";
export { publicTarget, selectAddress } from "./public-http.ts";
import { Parser } from "htmlparser2";
import { providerPlayer, xPost } from "../preview-source.ts";
import sharp from "sharp";

type Resource = { mime: string; bytes: Buffer } | { location: string };
const movie = /^video\/(mp4|webm)$/;
const raster = /^image\/(jpeg|webp|png|gif|avif)$/;
async function download(
  url: URL,
  signal: AbortSignal,
  json = false,
): Promise<Resource> {
  const res = await openPublic(
    url,
    signal,
    json ? "application/json" : "text/html,image/*,video/mp4,video/webm",
  );
  return new Promise((accept, reject) => {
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
    const manifest =
      url.hostname === "v.redd.it" &&
      url.pathname.endsWith("/DASHPlaylist.mpd") &&
      mime === "application/dash+xml";
    if (
      status !== 200 ||
      (json
        ? mime !== "application/json"
        : !manifest && !html && !raster.test(mime) && !movie.test(mime)) ||
      (res.headers["content-encoding"] ?? "identity") !== "identity"
    ) {
      reject(Error("Unavailable resource"));
      res.destroy();
      return;
    }
    const limit =
      html && socialPage(url)
        ? 2 * 1024 * 1024
        : html || json || manifest
          ? 256 * 1024
          : 4 * 1024 * 1024;
    if (movie.test(mime) && Number(res.headers["content-length"]) >= limit) {
      res.destroy();
      accept({ mime, bytes: Buffer.alloc(0) });
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    res.on("data", (chunk: Buffer) => {
      chunks.push(chunk.subarray(0, limit - size));
      size += chunk.length;
      if (size >= limit) {
        if (html) accept({ mime, bytes: Buffer.concat(chunks) });
        else if (movie.test(mime)) accept({ mime, bytes: Buffer.alloc(0) });
        else reject(Error("Image too large"));
        res.destroy();
      }
    });
    res.on("error", reject);
    res.on("end", () => accept({ mime, bytes: Buffer.concat(chunks) }));
  });
}

function clean(text: unknown, max = 180) {
  return typeof text === "string"
    ? text.replace(/\s+/g, " ").trim().slice(0, max)
    : "";
}

function metadata(bytes: Buffer) {
  const tags = new Map<string, string>();
  const images = new Map<string, Set<string>>();
  function add(key: string, value: unknown) {
    if (typeof value !== "string" || !value.trim() || value.length > 4096)
      return;
    const values = images.get(key) ?? new Set<string>();
    if (values.size < 6) values.add(value.trim());
    images.set(key, values);
  }
  let title = "",
    inside = false,
    body = false,
    schema = false,
    script = "";
  const parser = new Parser({
    onopentag(name, attrs) {
      if (name === "body") body = true;
      inside = !body && name === "title";
      if (name === "script" && attrs.type === "application/ld+json") {
        schema = true;
        script = "";
      }
      if (
        (name === "video" || name === "source") &&
        attrs.src &&
        /\.(mp4|webm)(?:[?#]|$)/i.test(attrs.src)
      )
        add("clip", attrs.src);
      if (
        name === "video" ||
        (name === "source" && movie.test(attrs.type ?? ""))
      )
        add("clip", attrs.src);
      if (name === "video") add("poster", attrs.poster);
      if (
        name === "img" &&
        !/avatar|logo|sprite|tracking|pixel|icon/i.test(
          [attrs.class, attrs.src, attrs.alt].join(" "),
        ) &&
        !(Number(attrs.width) < 100 || Number(attrs.height) < 80)
      ) {
        add("photo", attrs["data-src"] || attrs["data-original"] || attrs.src);
      }
      if (body) return;
      if (
        name === "link" &&
        (attrs.rel === "image_src" || attrs.itemprop === "image")
      )
        add("link", attrs.href);
      if (name !== "meta" || !attrs.content?.trim()) return;
      const key = (
        attrs.property ||
        attrs.name ||
        attrs.itemprop ||
        ""
      ).toLowerCase();
      if (key && !tags.has(key)) tags.set(key, attrs.content);
      if (
        /^(og:image(:secure_url|:url)?|twitter:image(:src)?|image|thumbnailurl)$/.test(
          key,
        )
      )
        add(key, attrs.content);
    },
    onclosetag(name) {
      if (name === "title") inside = false;
      if (name === "script" && schema) {
        schema = false;
        try {
          const data = JSON.parse(script);
          const entries = Array.isArray(data)
            ? data
            : [
                data,
                ...(Array.isArray(data?.["@graph"]) ? data["@graph"] : []),
              ];
          for (const entry of entries) {
            if (entry?.["@type"] === "VideoObject")
              add("clip", entry.contentUrl);
            add("clip", entry?.video?.contentUrl);
            for (const field of [
              entry?.thumbnailUrl,
              entry?.image,
              entry?.primaryImageOfPage,
            ]) {
              for (const image of Array.isArray(field) ? field : [field])
                add("schema", image?.contentUrl ?? image?.url ?? image);
            }
          }
        } catch {
          /* Ignore malformed or truncated structured data. */
        }
      }
    },
    ontext(value) {
      if (inside) title += value;
      if (schema) script += value;
    },
  });
  parser.end(bytes.toString());
  const first = (...keys: string[]) =>
    keys.map((k) => tags.get(k)?.trim()).find(Boolean) || "";
  return {
    title: clean(first("og:title", "twitter:title") || title),
    description: clean(
      first("og:description", "twitter:description", "description"),
      500,
    ),
    author: clean(first("author", "twitter:creator", "article:author")),
    site: clean(first("og:site_name", "twitter:site")),
    clip:
      [
        first("twitter:player:stream"),
        first("og:video:secure_url"),
        first("og:video:url"),
        first("og:video"),
        ...(images.get("clip") ?? []),
      ].find((value) => /\.(mp4|webm)(?:[?#]|$)/i.test(value)) ||
      [...(images.get("clip") ?? [])][0] ||
      (movie.test(first("og:video:type", "twitter:player:stream:content_type"))
        ? first(
            "twitter:player:stream",
            "og:video:secure_url",
            "og:video:url",
            "og:video",
          )
        : undefined),
    covers: [
      "og:image:secure_url",
      "og:image",
      "og:image:url",
      "twitter:image",
      "twitter:image:src",
      "image",
      "thumbnailurl",
      "link",
      "schema",
      "poster",
      "photo",
    ].flatMap((k) => Array.from(images.get(k) ?? [])),
  };
}

function youtubeCover(url: URL) {
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const id =
    host === "youtu.be"
      ? url.pathname.split("/")[1]
      : host === "youtube.com" || host === "youtube-nocookie.com"
        ? url.pathname === "/watch"
          ? url.searchParams.get("v")
          : /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1]
        : null;
  return id && /^[\w-]{11}$/.test(id)
    ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"
    : "";
}

function clipData(asset: { mime: string; bytes: Buffer }) {
  return "data:" + asset.mime + ";base64," + asset.bytes.toString("base64");
}

async function thumbnail(bytes: Buffer) {
  const pipeline = sharp(bytes, { limitInputPixels: 20_000_000 });
  const { format, pages = 1, width, height } = await pipeline.metadata();
  if (!format || !["jpeg", "png", "webp", "gif", "heif"].includes(format))
    throw Error("Unsupported format");
  const { data, info } = await pipeline
    .autoOrient()
    .resize(960, 960, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .timeout({ seconds: 3 })
    .toBuffer({ resolveWithObject: true });
  return {
    animation:
      pages > 1 &&
      (format === "gif" || format === "webp") &&
      width * height * pages <= 150_000_000
        ? "data:image/" + format + ";base64," + bytes.toString("base64")
        : undefined,
    src: "data:image/webp;base64," + data.toString("base64"),
    width: info.width,
    height: info.height,
  };
}

function xStream(source: unknown) {
  if (
    typeof source !== "string" ||
    !/^https:\/\/video\.twimg\.com\//i.test(source)
  )
    return;
  try {
    const url = new URL(source);
    publicTarget(url);
    if (/\.mp4$/i.test(url.pathname)) return url.href;
  } catch {
    /* Ignore malformed provider data. */
  }
}

type Variant = { url?: unknown; bitrate?: number };
function xVideo(media?: {
  url?: unknown;
  variants?: Variant[];
  formats?: Variant[];
}) {
  const choices = [media?.variants, media?.formats]
    .flatMap((list) => (Array.isArray(list) ? list : []))
    .filter((item) => xStream(item?.url))
    .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
  const stream = xStream(choices[0]?.url) ?? xStream(media?.url);
  if (!stream) return;
  const lightweight = xStream(choices.at(-1)?.url);
  return {
    stream,
    hoverStream: lightweight !== stream ? lightweight : undefined,
  };
}

function xImages(sources: unknown[]) {
  return sources
    .filter(
      (src): src is string =>
        typeof src === "string" && /^https:\/\/pbs\.twimg\.com\//i.test(src),
    )
    .flatMap((src) => {
      const url = new URL(src);
      url.searchParams.set("name", "medium");
      return [url.href, src];
    });
}

export async function extractPreview(
  href: string,
  read = download,
  capture = snapshot,
) {
  const signal = AbortSignal.timeout(8000);
  async function load(url: URL, timeout = signal, json = false) {
    for (let i = 0; i <= 3; i++) {
      publicTarget(url);
      const result = await read(url, timeout, json);
      if ("bytes" in result) return { ...result, url };
      if (json) throw Error("Unexpected API redirect");
      url = new URL(result.location, url);
    }
    throw Error("Too many redirects");
  }

  const target = new URL(href);
  publicTarget(target);
  const limit = (ms: number) =>
    AbortSignal.any([signal, AbortSignal.timeout(ms)]);
  const tried = new Set<string>();
  async function cover(candidates: string[], base: URL) {
    for (const source of candidates) {
      if (signal.aborted || tried.size >= 4) break;
      if (!source) continue;
      try {
        const url = new URL(source, base);
        url.hash = "";
        publicTarget(url);
        if (tried.has(url.href) || url.href === base.href) continue;
        tried.add(url.href);
        const asset = await load(url, limit(2400));
        if (!raster.test(asset.mime)) continue;
        const image = await thumbnail(asset.bytes);
        if (image.width >= 80 && image.height >= 60) return image;
      } catch {
        /* Try another public candidate within the shared deadline. */
      }
    }
  }

  const post = xPost(target);
  let social;
  if (post) {
    try {
      const response = await load(
        new URL("https://api.fxtwitter.com/i/status/" + post.id),
        limit(1900),
        true,
      );
      const tweet = JSON.parse(response.bytes.toString()).tweet;
      if (tweet?.id === post.id && !tweet.author?.protected) {
        const media = tweet.media?.all;
        const primary =
          media?.[post.index] ??
          media?.[0] ??
          tweet.media?.videos?.[post.index] ??
          tweet.media?.videos?.[0];
        const playback = xVideo(primary);
        const sources = [
          primary?.thumbnail_url,
          primary?.type === "photo" && primary.url,
          tweet.media?.photos?.[0]?.url,
          tweet.media?.videos?.[0]?.thumbnail_url,
          tweet.article?.cover_media?.media_info?.original_img_url,
        ];
        const author = clean(tweet.author?.name);
        social = {
          title: author ? author + " on X" : "Post on X",
          site: "X",
          author: clean(tweet.author?.screen_name),
          description: clean(tweet.text, 500),
        };
        const image = await cover(xImages(sources), target);
        if (image || playback) return { ...social, image, ...playback };
      }
    } catch {
      // The embed card can still respond when the JSON endpoint is slow.
      try {
        const endpoint = new URL("https://fxtwitter.com/i/status/" + post.id);
        publicTarget(endpoint);
        const card = await read(endpoint, limit(3100));
        if ("bytes" in card && card.mime === "text/html") {
          const { covers, title, description, author, clip } = metadata(
            card.bytes,
          );
          const stream = xStream(clip);
          const image = await cover(xImages(covers), target);
          if (image || stream)
            return { title, description, author, site: "X", image, stream };
        }
      } catch {
        /* Fall through to X's public page. */
      }
    }
  }

  const endpoint = platformAPI(target);
  if (endpoint) {
    try {
      const api = await load(endpoint, limit(1700), true);
      const details = platformDetails(api.bytes);
      if (details) {
        const image = await cover([details.cover], target);
        if (image || details.stream)
          return {
            image,
            title: clean(details.title),
            author: clean(details.author),
            site: details.site,
            stream: details.stream,
          };
      }
    } catch {
      /* Continue with the public page. */
    }
  }
  const player = providerPlayer(target);
  if (player?.name === "Reddit") {
    try {
      const embed = await load(new URL(player.src), limit(2300));
      const media = socialMedia(embed.url, embed.bytes.toString());
      if (media) {
        const poster = cover([media.poster ?? ""], embed.url);
        let stream = media.stream;
        try {
          const manifest = await load(
            new URL("DASHPlaylist.mpd", stream),
            limit(1500),
          );
          if (manifest.mime === "application/dash+xml") {
            const heights = Array.from(
              manifest.bytes
                .toString()
                .matchAll(/<BaseURL>\s*DASH_(\d{2,4})\.mp4\s*<\/BaseURL>/g),
              (match) => Number(match[1]),
            ).filter((height) => height <= 1080);
            if (heights.length)
              stream = new URL("DASH_" + Math.max(...heights) + ".mp4", stream)
                .href;
          }
        } catch {
          /* The public preview still plays without the manifest. */
        }
        return {
          site: "Reddit",
          stream,
          hoverStream: media.stream,
          image: await poster,
        };
      }
    } catch {
      /* Try original post. */
    }
  }
  const video = youtubeCover(target);
  const videoImage = video ? cover([video], target) : undefined;
  try {
    const page = await load(target, video ? limit(1250) : signal);
    if (raster.test(page.mime)) return { image: await thumbnail(page.bytes) };
    if (movie.test(page.mime))
      return page.bytes.length
        ? { clip: clipData(page) }
        : { stream: page.url.href };
    const { covers, clip, ...fields } = metadata(page.bytes);
    async function getClip() {
      if (!clip) return;
      try {
        const asset = await load(new URL(clip, page.url), limit(1700));
        if (movie.test(asset.mime))
          return asset.bytes.length
            ? { clip: clipData(asset) }
            : { stream: asset.url.href };
      } catch {
        /* The poster remains usable. */
      }
    }
    const embedded = socialMedia(page.url, page.bytes.toString());
    const videoData = embedded
      ? Promise.resolve({
          stream: embedded.stream,
          hoverStream: embedded.hoverStream,
        })
      : getClip();
    const image =
      (await videoImage) ??
      (await cover(
        [
          youtubeCover(page.url),
          embedded?.poster ?? "",
          ...embeddedImages(page.url, page.bytes.toString()),
          ...covers,
        ],
        page.url,
      ));
    const media = await videoData;
    const resolved = providerPlayer(page.url)
      ? page.url.origin + page.url.pathname
      : undefined;
    if (image || media || resolved)
      return { ...(social ?? fields), image, ...media, resolved };
    if (social) return social;
    if (
      !post &&
      !video &&
      /<body[\s>]/i.test(page.bytes.toString()) &&
      page.bytes.length > 40
    ) {
      try {
        const png = await capture(page.bytes);
        if (png)
          return { ...fields, image: await thumbnail(png), snapshot: true };
      } catch {
        /* Chromium may not be installed on this host. */
      }
    }
    if (!Object.values(fields).some(Boolean)) throw Error("No metadata");
    return fields;
  } catch (error) {
    if (social) return social;
    if (videoImage) {
      const image = await videoImage;
      if (image) return { site: "YouTube", image };
    }
    throw error;
  }
}
