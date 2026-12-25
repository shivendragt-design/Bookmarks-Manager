import { CoverChoice, HoverClip } from "./VisualControls";
import { CollectionName } from "./collections";
import Image from "next/image";
import { useState, useId, useRef } from "react";
import {
  Menu,
  MenuTrigger,
  MenuContextTrigger,
  MenuContent,
  MenuItem,
} from "@ui-sdk/react/menu";
import {
  Play,
  Folder,
  Pencil,
  FolderInput,
  ImageOff,
  ArrowUpRight,
  Ellipsis,
  Link2,
  Copy,
} from "lucide-react";
import type { Bookmark } from "./data";
import type { Metadata, PreviewState } from "./use-previews";
import { xPost } from "../preview-source";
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

export function Cover({
  image,
  alt = "",
}: {
  image: NonNullable<Metadata["image"]>;
  alt?: string;
}) {
  return (
    <Image
      unoptimized
      draggable={false}
      alt={alt}
      width={image.width}
      height={image.height}
      src={image.src}
    />
  );
}
function SourceMark({ host }: { host: string }) {
  return (
    <span className="monogram" aria-hidden="true">
      {host[0].toUpperCase()}
    </span>
  );
}
export function LinkInfo({
  item,
  provider,
  expanded = false,
  showCollection = false,
  preview,
  changeCover,
  refresh,
}: {
  item: Bookmark;
  provider?: { name: string; open: boolean; toggle: () => void };
  expanded?: boolean;
  showCollection?: boolean;
  preview?: PreviewState;
  changeCover?: (file?: File) => Promise<void>;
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
      {expanded ? (
        <span className="link-source f-meta">
          <Folder />
          <CollectionName id={item.collection} />
        </span>
      ) : (
        <span className="link-source f-meta">
          <SourceMark host={host} />
          <span>
            {label !== host && host}
            {label !== host && showCollection && " · "}
            {showCollection && <CollectionName id={item.collection} />}
          </span>
        </span>
      )}
      <span className={expanded ? "f-heading" : "f-label"}>{label}</span>
      {expanded && credit && <span className="f-meta">{credit}</span>}
      {data?.description && (
        <span className="link-description">{data.description}</span>
      )}
      {(expanded || (detail && !data?.description)) && (
        <span className="link-path f-meta" dir="auto">
          {expanded ? address : detail}
        </span>
      )}
      {expanded && provider && (
        <span className="f-line">
          <button className="f-btn" onClick={provider.toggle}>
            {provider.open
              ? "Close player"
              : "Load " + provider.name + " player"}
          </button>
          {!provider.open && (
            <span className="f-meta">
              Loads content directly from {provider.name}.
            </span>
          )}
        </span>
      )}
      {expanded && refresh && !data?.custom && xPost(new URL(item.url)) && (
        <span className="f-meta">
          Fetching sends the post ID to FxTwitter and may visit X.
        </span>
      )}
      {expanded && refresh && (
        <span className="f-line">
          {!data?.custom && (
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
          )}
          {changeCover && (
            <CoverChoice custom={!!data?.custom} change={changeCover} />
          )}
          <span role="status" className="f-meta">
            {status === "failed"
              ? "Preview unavailable"
              : data?.custom
                ? "Custom cover · stored locally"
                : data?.snapshot
                  ? "Static page capture"
                  : !data && !status
                    ? "Loads via the app server"
                    : ""}
          </span>
        </span>
      )}
    </span>
  );
}

export function Result({
  dragRef,
  item,
  list,
  feedback,
  edit,
  open,
  global,
  preview,
}: {
  item: Bookmark;
  list: boolean;
  dragRef?: React.RefObject<Bookmark | null>;
  edit: (item: Bookmark, moving?: boolean) => void;
  feedback: (text: string, error?: boolean) => void;
  open: () => void;
  global: boolean;
  preview?: PreviewState;
}) {
  const data = preview?.data;
  const link = item.size ? null : linkLabel(item.url, item.title, data?.title);
  const kind =
    !data?.custom && data?.motion
      ? "Video"
      : data?.image?.animation
        ? "Animation"
        : "Web";
  const name = link?.label ?? item.title;
  const description = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const href = item.url;
  const original = item.size ? "Open artwork" : "Open original";
  async function copy(title: boolean) {
    try {
      await navigator.clipboard.writeText(
        title ? name : new URL(href, location.href).href,
      );
      feedback(title ? "Title copied" : "Link copied");
    } catch {
      feedback("Couldn’t copy. Check clipboard access.", true);
    }
  }
  return (
    <div
      className={list ? "result result-line" : "result result-tile"}
      draggable={!!link}
      onDragStart={(e) => {
        if (!dragRef || !link) return;
        dragRef.current = item;
        e.dataTransfer.setData("application/x-bookmark", "move");
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragEnd={() => {
        if (dragRef) dragRef.current = null;
      }}
      data-plain={(!!link && !data?.image) || undefined}
    >
      <Menu>
        <MenuContextTrigger
          render={<button type="button" />}
          tabIndex={0}
          className={list ? "f-row library-row" : "f-tile"}
          data-web={!!link || undefined}
          aria-busy={preview?.status === "loading" || undefined}
          aria-label={list || link ? undefined : name}
          aria-haspopup="dialog"
          aria-describedby={link ? description : undefined}
          onClick={open}
          onKeyDownCapture={(event) => {
            // macOS Chromium doesn't dispatch a native context menu for Shift+F10.
            if (event.shiftKey && event.key === "F10") {
              event.preventDefault();
              event.stopPropagation();
              trigger.current?.click();
            }
          }}
        >
          {link && (
            <span hidden id={description}>
              {link.address} · <CollectionName id={item.collection} />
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
                  {link?.host ?? item.kind}
                  {global && (
                    <>
                      {" "}
                      · <CollectionName id={item.collection} />
                    </>
                  )}
                </span>
              </span>
              <span className="f-meta row-detail">
                {item.size ? item.size.join(" × ") : kind}
              </span>
            </>
          ) : link ? (
            data?.image ? (
              <>
                <Cover image={data.image} />
                {data.image.animation && (
                  <Image
                    unoptimized
                    className="animated-cover"
                    src={data.image.animation}
                    width={data.image.width}
                    height={data.image.height}
                    alt=""
                  />
                )}
                <SourceMark host={link.host} />
                <span className="f-caption">
                  {name}
                  <span className="block card-host">
                    {link.host}
                    {global && (
                      <>
                        {" "}
                        · <CollectionName id={item.collection} />
                      </>
                    )}
                  </span>
                </span>
              </>
            ) : (
              <LinkInfo item={item} showCollection={global} preview={preview} />
            )
          ) : (
            <>
              <Artwork item={item} />
              <span className="f-caption">
                {item.title}
                <span className="card-kind">{item.kind}</span>
              </span>
            </>
          )}
          {!list && kind !== "Web" && (
            <span className="play-mark">
              <Play fill="currentColor" size={12} />
              <span className="sr-only">{kind}</span>
            </span>
          )}
          {!list && data?.motion && !data.custom && (
            <HoverClip url={href} stream={data.hoverStream ?? data.stream} />
          )}
        </MenuContextTrigger>
        <MenuTrigger
          ref={trigger}
          className="card-action card-more"
          aria-label={"Actions for " + name}
        >
          <Ellipsis />
        </MenuTrigger>
        {!list && (
          <a
            className="card-action card-source"
            href={href}
            aria-label={original + " for " + name}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ArrowUpRight />
          </a>
        )}
        <MenuContent
          className="card-menu folio-popup"
          align="end"
          sideOffset={4}
          collisionPadding={8}
        >
          <MenuItem
            value="original"
            render={<a href={href} target="_blank" rel="noopener noreferrer" />}
          >
            <ArrowUpRight />
            {original}
          </MenuItem>
          {!item.size && (
            <>
              <MenuItem value="edit" onSelect={() => edit(item)}>
                <Pencil />
                Edit bookmark
              </MenuItem>
              <MenuItem value="move" onSelect={() => edit(item, true)}>
                <FolderInput />
                Move to…
              </MenuItem>
            </>
          )}
          <MenuItem value="link" onSelect={() => void copy(false)}>
            <Link2 />
            Copy link
          </MenuItem>
          <MenuItem value="title" onSelect={() => void copy(true)}>
            <Copy />
            Copy title
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
}
