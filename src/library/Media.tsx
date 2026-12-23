import Image from "next/image";
import { useState, useId } from "react";
import { Folder, ImageOff } from "lucide-react";
import type { Bookmark } from "./data";
import type { Metadata, PreviewState } from "./use-previews";
import { linkLabel } from "./link-label";

export function Artwork({ item }: { item: Bookmark }) {
  const [failed, setFailed] = useState(false);
  return item.size && !failed ? (
    <Image
      unoptimized
      draggable={false}
      width={item.size[0]}
      height={item.size[1]}
      src={item.url}
      alt={item.title}
      onError={() => setFailed(true)}
    />
  ) : (
    <span className="unavailable">
      <ImageOff />
      Preview unavailable
    </span>
  );
}

function Cover({ image }: { image: NonNullable<Metadata["image"]> }) {
  return (
    <Image
      unoptimized
      draggable={false}
      alt=""
      width={image.width}
      height={image.height}
      src={image.src}
    />
  );
}
export function LinkInfo({
  item,
  expanded = false,
  showCollection = false,
  preview,
  refresh,
}: {
  item: Bookmark;
  expanded?: boolean;
  showCollection?: boolean;
  preview?: PreviewState;
  refresh?: () => void;
}) {
  const { data, status } = preview ?? {};
  const credit = [data?.site, data?.author].filter(Boolean).join(" · ");
  const { host, label, detail, address } = linkLabel(
    item.url,
    item.title,
    data?.title,
  );
  return (
    <span className={expanded ? "link-info expanded" : "link-info"}>
      {expanded && data?.image && <Cover image={data.image} />}
      {expanded ? (
        <span className="link-source f-meta">
          <Folder />
          {item.collection}
        </span>
      ) : (
        <span className="link-source f-meta">
          <span className="monogram" aria-hidden="true">
            {host[0].toUpperCase()}
          </span>
          <span>{host}</span>
        </span>
      )}
      {label !== host && (
        <span className={expanded ? "f-heading" : "f-label"}>{label}</span>
      )}
      {expanded && credit && <span className="f-meta">{credit}</span>}
      {data?.description && (
        <span className="link-description">{data.description}</span>
      )}
      {(expanded || (detail && !data?.description)) && (
        <span className="link-path f-meta" dir="auto">
          {expanded ? address : detail}
        </span>
      )}
      {expanded && refresh && (
        <span className="f-line">
          <button
            className="f-btn"
            disabled={status === "loading"}
            onClick={refresh}
          >
            {status === "loading"
              ? "Fetching preview…"
              : status === "failed"
                ? "Retry preview"
                : data
                  ? "Refresh preview"
                  : "Fetch preview"}
          </button>
          <span role="status" className="f-meta">
            {status === "failed"
              ? "Preview unavailable"
              : !data && !status
                ? "Loads via the app server"
                : ""}
          </span>
        </span>
      )}
      {!expanded && showCollection && (
        <span className="f-meta">{item.collection}</span>
      )}
    </span>
  );
}

export function Result({
  item,
  list,
  open,
  global,
  preview,
}: {
  item: Bookmark;
  list: boolean;
  open: () => void;
  global: boolean;
  preview?: PreviewState;
}) {
  const data = preview?.data;
  const link = item.size ? null : linkLabel(item.url, item.title, data?.title);
  const name = link?.label ?? item.title;
  const description = useId();
  return (
    <button
      className={list ? "f-row library-row" : "f-tile"}
      data-web={!!link || undefined}
      aria-busy={preview?.status === "loading" || undefined}
      aria-label={name}
      aria-describedby={link ? description : undefined}
      onClick={open}
    >
      {link && (
        <span hidden id={description}>
          {link.address} · {item.collection}
        </span>
      )}
      {list ? (
        <>
          <span className="row-thumb" aria-hidden="true">
            {data?.image ? (
              <Cover image={data.image} />
            ) : link ? (
              link.host[0].toUpperCase()
            ) : (
              <Artwork item={item} />
            )}
          </span>
          <span className="row-name">
            <span className="f-label">{name}</span>
            <span className="f-meta">
              {data?.site || link?.address || item.kind}
              {global && " · " + item.collection}
            </span>
          </span>
          <span className="f-meta row-detail">
            {item.size ? item.size.join(" × ") : "Web"}
          </span>
        </>
      ) : link ? (
        data?.image ? (
          <>
            <Cover image={data.image} />
            <span className="f-caption">
              {name}
              <span className="block">
                {link.host}
                {global && " · " + item.collection}
              </span>
            </span>
          </>
        ) : (
          <LinkInfo item={item} showCollection={global} preview={preview} />
        )
      ) : (
        <>
          <Artwork item={item} />
          <span className="f-caption">{item.title}</span>
        </>
      )}
    </button>
  );
}
