import Image from "next/image";
import { useState, useId } from "react";
import { Folder, ImageOff } from "lucide-react";
import type { Bookmark } from "./data";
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

export function LinkInfo({
  item,
  expanded = false,
  showCollection = false,
}: {
  item: Bookmark;
  expanded?: boolean;
  showCollection?: boolean;
}) {
  const { host, label, detail, address } = linkLabel(item.url, item.title);
  return (
    <span className={expanded ? "link-info expanded" : "link-info"}>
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
      {(expanded || detail) && (
        <span className="link-path f-meta" dir="auto">
          {expanded ? address : detail}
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
}: {
  item: Bookmark;
  list: boolean;
  open: () => void;
  global: boolean;
}) {
  const link = item.size ? null : linkLabel(item.url, item.title);
  const name = link?.label ?? item.title;
  const description = useId();
  return (
    <button
      className={list ? "f-row library-row" : "f-tile"}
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
            {link ? link.host[0].toUpperCase() : <Artwork item={item} />}
          </span>
          <span className="row-name">
            <span className="f-label">{name}</span>
            <span className="f-meta">
              {link?.address ?? item.kind}
              {global && " · " + item.collection}
            </span>
          </span>
          <span className="f-meta row-detail">
            {item.size ? item.size.join(" × ") : "Web"}
          </span>
        </>
      ) : link ? (
        <LinkInfo item={item} showCollection={global} />
      ) : (
        <>
          <Artwork item={item} />
          <span className="f-caption">{item.title}</span>
        </>
      )}
    </button>
  );
}
