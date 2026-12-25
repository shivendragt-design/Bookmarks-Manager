export function xPost(url: URL) {
  if (!/^(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com$/.test(url.hostname)) return;
  const match =
    /^\/(?:i\/web|\w+)\/status(?:es)?\/(\d{1,20})(?:\/(?:photo|video)\/([1-4]))?\/?$/i.exec(
      url.pathname,
    );
  if (match) return { id: match[1], index: Number(match[2] ?? 1) - 1 };
}

export function previewPreference(url: URL) {
  return xPost(url) ? "fetch-x-previews" : "fetch-previews";
}

// Construct player URLs from recognised public IDs only, never from embed markup.
export function providerPlayer(url: URL) {
  if (
    url.username ||
    url.password ||
    url.port ||
    !["http:", "https:"].includes(url.protocol)
  )
    return;
  const host = url.hostname.replace(/^(www|m|old|player)\./, "");
  const path = url.pathname;
  const reel = /^\/(?:reel|reels|p)\/([\w-]+)\/?$/.exec(path)?.[1];
  if (host === "instagram.com" && reel)
    return {
      name: "Instagram",
      src:
        "https://www.instagram.com/" +
        (path.startsWith("/p/") ? "p" : "reel") +
        "/" +
        reel +
        "/embed/",
    };
  const pin = /^\/pin\/(?:[\w-]+--)?(\d+)\/?$/.exec(path)?.[1];
  if (host === "pinterest.com" && pin)
    return {
      name: "Pinterest",
      src: "https://assets.pinterest.com/ext/embed.html?id=" + pin,
    };
  const reddit = /^\/(?:r\/(\w+)\/)?comments\/([a-z0-9]+)(?:\/|$)/i.exec(path);
  if (host === "reddit.com" && reddit)
    return {
      name: "Reddit",
      src:
        "https://embed.reddit.com/" +
        (reddit[1] ? "r/" + reddit[1] + "/" : "") +
        "comments/" +
        reddit[2] +
        "/?embed=true",
    };
  const yt =
    host === "youtu.be"
      ? path.slice(1)
      : host === "youtube.com" || host === "youtube-nocookie.com"
        ? path === "/watch"
          ? url.searchParams.get("v")
          : /^\/(?:shorts|embed|live)\/([\w-]+)/.exec(path)?.[1]
        : null;
  if (yt && /^[\w-]{11}$/.test(yt))
    return {
      name: "YouTube",
      src: "https://www.youtube-nocookie.com/embed/" + yt,
    };
  const vimeo = /^\/(?:video\/)?(\d+)\/?$/.exec(path)?.[1];
  if (host === "vimeo.com" && vimeo)
    return { name: "Vimeo", src: "https://player.vimeo.com/video/" + vimeo };
  const tik = /^\/@[\w.-]+\/video\/(\d+)\/?$/.exec(path)?.[1];
  if (host === "tiktok.com" && tik)
    return { name: "TikTok", src: "https://www.tiktok.com/player/v1/" + tik };
}
