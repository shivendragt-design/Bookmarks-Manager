// Recognise only first-party endpoints. Never forward bookmark query strings.
export function platformAPI(url: URL) {
  const host = url.hostname.replace(/^(www|old|m|player)\./, "");
  if (host === "vimeo.com") {
    const id = /^\/(?:video\/)?(\d+)\/?$/.exec(url.pathname)?.[1];
    if (id)
      return new URL(
        "https://vimeo.com/api/oembed.json?url=https://vimeo.com/" + id,
      );
  }
  if (host === "reddit.com" || host === "redd.it") {
    const id = (
      host === "redd.it"
        ? /^\/([a-z0-9]+)\/?$/i
        : /^\/(?:r\/[^/]+\/)?comments\/([a-z0-9]+)(?:\/|$)/i
    ).exec(url.pathname)?.[1];
    if (id)
      return new URL(
        "https://www.reddit.com/comments/" + id + ".json?raw_json=1&limit=1",
      );
  }
}

export function platformDetails(bytes: Buffer) {
  const data = JSON.parse(bytes.toString());
  const entry = data?.[0]?.data?.children?.[0]?.data;
  if (entry?.over_18 || entry?.spoiler) return;
  const post = entry ?? data;
  const gallery = post?.gallery_data?.items?.[0]?.media_id;
  const cover =
    post?.thumbnail_url ??
    post?.preview?.images?.[0]?.source?.url ??
    post?.media_metadata?.[gallery]?.s?.u ??
    post?.thumbnail;

  const video =
    entry?.secure_media?.reddit_video?.fallback_url ??
    entry?.media?.reddit_video?.fallback_url ??
    entry?.preview?.reddit_video_preview?.fallback_url ??
    entry?.crosspost_parent_list?.[0]?.secure_media?.reddit_video?.fallback_url;
  const image =
    typeof cover === "string" && cover.startsWith("https://") ? cover : "";
  if (
    !image &&
    !(typeof video === "string" && video.startsWith("https://v.redd.it/"))
  )
    return;
  return {
    stream:
      typeof video === "string" && video.startsWith("https://v.redd.it/")
        ? video
        : undefined,
    cover: image,
    title: post.title,
    author: post.author_name ?? post.author,
    site: entry ? "Reddit" : "Vimeo",
  };
}

export function embeddedImages(url: URL, html: string) {
  const host = url.hostname;
  const key = /(^|\.)instagram\.com$/.test(host)
    ? "display_url|thumbnail_src|poster_url"
    : /(^|\.)pinterest\.com$/.test(host)
      ? "image_url|orig_url|url"
      : /(^|\.)substack\.com$/.test(host)
        ? "cover_image|social_image|coverImage"
        : null;
  if (!key) return [];
  const matches = html
    .replaceAll('\\"', '"')
    .matchAll(new RegExp('"(' + key + ')"\\s*:\\s*"([^"]{1,4096})"', "g"));
  const results: string[] = [];
  for (const match of matches) {
    try {
      const src = new URL(JSON.parse('"' + match[2] + '"'));
      if (src.protocol !== "https:") continue;
      if (
        host.endsWith("pinterest.com") &&
        (!src.hostname.endsWith(".pinimg.com") ||
          !/^\/(originals|[0-9]{3,4}x)\//.test(src.pathname))
      )
        continue;
      results.push(src.href);
      if (results.length >= 4) break;
    } catch {
      /* Ignore incomplete JSON. */
    }
  }
  return results;
}

export function socialPage(url: URL) {
  return /(^|\.)(pinterest\.com|instagram\.com|reddit\.com|tiktok\.com|substack\.com)$/.test(
    url.hostname,
  );
}

export function socialMedia(url: URL, html: string) {
  if (!socialPage(url)) return;
  const host = url.hostname;
  const source = html
    .replaceAll('\\"', '"')
    .replaceAll("\\/", "/")
    .replaceAll("&amp;", "&");
  const candidates: string[] = [];
  let poster: string | undefined;
  function add(raw: string, domain: RegExp) {
    try {
      const u = new URL(JSON.parse('"' + raw + '"'));
      if (
        u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        !u.port &&
        domain.test(u.hostname) &&
        !u.pathname.endsWith(".m3u8")
      )
        candidates.push(u.href);
    } catch {
      /* Truncated or invalid URL. */
    }
  }
  if (host.endsWith("pinterest.com")) {
    const start = source.search(/"video_list"\s*:\s*\{/);
    if (start < 0) return;
    const block =
      source.slice(start, start + 16000).split(/"video_list"/)[1] ?? "";
    for (const m of block.matchAll(
      /"url"\s*:\s*"(https:\/\/[^"]{1,4096}?\.mp4(?:\?[^"]*)?)"/gi,
    ))
      add(m[1], /\.pinimg\.com$/);
    poster = /"thumbnail"\s*:\s*"(https:\/\/i\.pinimg\.com\/[^"]+)"/.exec(
      block,
    )?.[1];
  } else if (host.endsWith("instagram.com")) {
    const raw =
      /"video_url"\s*:\s*"([^"]+)"/.exec(source)?.[1] ??
      /"video_versions"\s*:\s*\[[^\]]{0,2048}?"url"\s*:\s*"([^"]+)"/.exec(
        source,
      )?.[1];
    if (raw) add(raw, /\.(cdninstagram\.com|fbcdn\.net)$/);
  } else if (host.endsWith("reddit.com")) {
    const id = /\/comments\/([a-z0-9]+)/i.exec(url.pathname)?.[1];
    if (!id) return;
    for (const [tag] of source.matchAll(
      /<[^<>]*\bpost-id="t3_[a-z0-9]+"[^<>]*>/gi,
    )) {
      if (!tag.includes('post-id="t3_' + id + '"')) continue;
      const raw = /\bpreview="(https:\/\/v\.redd\.it\/[^"]+\.mp4[^"]*)"/.exec(
        tag,
      )?.[1];
      if (raw) {
        add(raw, /^v\.redd\.it$/);
        poster = /\bposter="([^"]+)"/.exec(tag)?.[1];
        break;
      }
    }
  } else if (host.endsWith("tiktok.com")) {
    const raw = /"playAddr"\s*:\s*"([^"]+)"/.exec(source)?.[1];
    if (raw) add(raw, /\.(tiktokcdn\.com|tiktok\.com|tiktokv\.com)$/);
  } else {
    const raw = /"video_url"\s*:\s*"([^"]+\.mp4[^"]*)"/.exec(source)?.[1];
    if (raw) add(raw, /\.(substack\.com|substackcdn\.com)$/);
  }
  const stream = candidates.find((s) => s.includes("/720p/")) ?? candidates[0];
  if (stream)
    return {
      stream,
      poster,
      hoverStream: candidates.find((s) => /\/(360|480)p\//.test(s)),
    };
}
