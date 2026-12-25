import { Resolver } from "node:dns/promises";
import { request as http } from "node:http";
import { request as https } from "node:https";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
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
export async function openPublic(
  url: URL,
  signal: AbortSignal,
  accept: string,
  range?: string,
) {
  const host = publicTarget(url);
  const address = await resolve(host, signal);
  // Pin connections to the checked answer, preserving the HTTP and TLS host.
  return new Promise<import("node:http").IncomingMessage>((resolve, reject) => {
    const req = (url.protocol === "https:" ? https : http)(
      {
        hostname: address,
        servername: host,
        agent: false,
        signal,
        path: url.pathname + url.search,
        headers: {
          Host: host,
          Accept: accept,
          "Accept-Encoding": "identity",
          "User-Agent": "BookmarkPreview/1.0",
          ...(range ? { Range: range } : {}),
        },
      },
      resolve,
    );
    req.on("error", reject);
    req.end();
  });
}
