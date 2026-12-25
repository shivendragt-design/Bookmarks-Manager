import { Menu } from "@base-ui/react/menu";
import {
  Plus,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Pencil,
  Ellipsis,
} from "lucide-react";
import type { Collections, Entry, Draft } from "./collections";
import { Mark } from "./CollectionEditor";
import { useLayoutEffect, useRef } from "react";
import {
  House,
  PanelLeft,
  Inbox,
  Heart,
  Bookmark,
  Palette,
  Clapperboard,
  Sparkles,
  PanelsTopLeft,
  LayoutPanelTop,
  Globe,
  Wrench,
  Blocks,
  BookOpen,
  Newspaper,
  Cpu,
  Shirt,
  Footprints,
  Watch,
  Archive,
  Trash2,
  Settings,
  X,
} from "lucide-react";
import { Drawer } from "@base-ui/react/drawer";
import { Tool } from "./Controls";
import { groups } from "./data";
export const icons: Record<string, typeof House> = {
  Home: House,
  Inbox: Inbox,
  Favourites: Heart,
  "All Bookmarks": Bookmark,
  "Design Inspiration": Palette,
  "Motion Design": Clapperboard,
  "Micro Animations": Sparkles,
  "UI References": PanelsTopLeft,
  Moodboards: LayoutPanelTop,
  Websites: Globe,
  Tools: Wrench,
  Skills: Blocks,
  Books: BookOpen,
  Reading: Newspaper,
  "Cool Tech": Cpu,
  Clothes: Shirt,
  Shoes: Footprints,
  Accessories: Watch,
  Archive: Archive,
  Trash: Trash2,
  Settings: Settings,
};
type NavProps = {
  page: string;
  go: (name: string) => void;
  model: Collections;
  manage: (d: Draft) => void;
  dropLink: (id: string) => void;
};
function Row({
  entry,
  model,
  manage,
  page,
  go,
  dropLink,
}: NavProps & { entry: Entry }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const { id, name, section, icon } = entry;
  const peers = model.active.filter((r) => r.section === section);
  const index = peers.indexOf(entry);
  return (
    <div
      className="collection-row"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("application/x-collection", id);
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(e) => {
        if (
          e.dataTransfer.types.some(
            (t) =>
              t === "application/x-bookmark" ||
              t === "application/x-collection",
          )
        ) {
          e.preventDefault();
          e.currentTarget.dataset.over = "true";
        }
      }}
      onDragLeave={(e) => delete e.currentTarget.dataset.over}
      onDrop={(e) => {
        e.preventDefault();
        delete e.currentTarget.dataset.over;
        const from = e.dataTransfer.getData("application/x-collection");
        if (from) model.reorder(from, id);
        else dropLink(id);
      }}
    >
      <button
        className="f-nav min-w-0"
        aria-current={page === id ? "page" : undefined}
        onClick={() => go(id)}
        onContextMenu={(e) => {
          e.preventDefault();
          trigger.current?.click();
        }}
        onKeyDown={(e) => {
          if (e.shiftKey && e.key === "F10") {
            e.preventDefault();
            trigger.current?.click();
          }
        }}
      >
        <Mark icon={icon} />
        <span className="truncate">{name}</span>
      </button>
      <Menu.Root>
        <Menu.Trigger
          ref={trigger}
          className="icon row-actions"
          aria-label={"Manage " + name}
        >
          <Ellipsis />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner className="picker-anchor" align="end" sideOffset={4}>
            <Menu.Popup className="folio-popup card-menu">
              <Menu.Item onClick={() => manage({ entry })}>
                <Pencil />
                Rename or change icon
              </Menu.Item>
              {index > 0 && (
                <Menu.Item
                  onClick={() => model.reorder(id, peers[index - 1].id)}
                >
                  <ArrowUp />
                  Move up
                </Menu.Item>
              )}
              {index < peers.length - 1 && (
                <Menu.Item
                  onClick={() => model.reorder(id, peers[index + 1].id)}
                >
                  <ArrowDown />
                  Move down
                </Menu.Item>
              )}
              <Menu.Item onClick={() => manage({ entry, deleting: true })}>
                <Trash2 />
                Delete collection
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}
function Links(props: NavProps) {
  const { page, go, model, manage, dropLink } = props;
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scroller.current
      ?.querySelector<HTMLElement>("[aria-current]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [page]);
  useLayoutEffect(() => {
    const el = scroller.current!;
    function update() {
      el.toggleAttribute("data-above", el.scrollTop > 1);
      el.toggleAttribute(
        "data-below",
        el.scrollTop + el.clientHeight < el.scrollHeight - 1,
      );
    }
    const resize = new ResizeObserver(update);
    resize.observe(el);
    for (const group of el.children) resize.observe(group);
    el.addEventListener("scroll", update);
    update();
    return () => {
      resize.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);
  function fixed(name: string) {
    const Icon = icons[name];
    return (
      <button
        key={name}
        className="f-nav"
        aria-current={page === name ? "page" : undefined}
        onClick={() => go(name)}
        onDragOver={(e) => {
          if (
            name === "Inbox" &&
            e.dataTransfer.types.includes("application/x-bookmark")
          )
            e.preventDefault();
        }}
        onDrop={(e) => {
          if (name === "Inbox") {
            e.preventDefault();
            dropLink(name);
          }
        }}
      >
        <Icon />
        {name}
      </button>
    );
  }
  return (
    <nav aria-label="Library navigation">
      <div className="nav-scroll" ref={scroller}>
        {(["Library", "Collections", "Wishlist"] as const).map((section) => {
          const folded = model.folded.includes(section);
          return (
            <div key={section} role="group" aria-label={section}>
              <div className="section-head f-meta">
                <button
                  aria-expanded={!folded}
                  onClick={() => model.toggle(section)}
                >
                  {section}
                  <ChevronRight />
                </button>
                {section !== "Library" && (
                  <button
                    className="icon"
                    aria-label={"New collection in " + section}
                    onClick={() =>
                      manage({ entry: { id: "", name: "", icon: "", section } })
                    }
                  >
                    <Plus />
                  </button>
                )}
              </div>
              {!folded &&
                (section === "Library"
                  ? groups.Library.map(fixed)
                  : model.active
                      .filter((r) => r.section === section)
                      .map((entry) => (
                        <Row key={entry.id} {...props} entry={entry} />
                      )))}
            </div>
          );
        })}
      </div>
      <div role="group" aria-label="More">
        {groups.More.map(fixed)}
      </div>
    </nav>
  );
}
export default function Navigation({
  page,
  go,
  open,
  setOpen,
  trigger,
  collapsed,
  toggleNav,
  model,
  manage,
  dropLink,
}: NavProps & {
  open: boolean;
  setOpen: (open: boolean) => void;
  trigger: React.RefObject<HTMLButtonElement | null>;
  collapsed: boolean;
  toggleNav: () => void;
}) {
  return (
    <>
      <aside className="f-rail" hidden={collapsed}>
        <div className="f-line f-between rail-header">
          <span className="f-heading">Bookmarks</span>
          <Tool
            label="Hide sidebar"
            hint="Hide sidebar · ⌘ B"
            className="sidebar-toggle"
            aria-expanded={true}
            onClick={toggleNav}
          >
            <PanelLeft />
          </Tool>
        </div>
        <Links
          model={model}
          manage={manage}
          dropLink={dropLink}
          page={page}
          go={go}
        />
      </aside>
      <Drawer.Root swipeDirection="left" open={open} onOpenChange={setOpen}>
        {/* Keep Chromium from redirecting gutter touches to a nearby tile. */}
        <Drawer.SwipeArea
          className="drawer-edge"
          onClick={(event) => event.preventDefault()}
        />
        <Drawer.Portal>
          <Drawer.Backdrop className="drawer-shade" />
          <Drawer.Viewport className="drawer-viewport">
            <Drawer.Popup className="drawer" finalFocus={trigger}>
              <div className="f-line f-between">
                <Drawer.Title className="f-heading">Bookmarks</Drawer.Title>
                <Drawer.Close className="icon" aria-label="Close navigation">
                  <X />
                </Drawer.Close>
              </div>
              <Links
                model={model}
                manage={manage}
                dropLink={dropLink}
                page={page}
                go={(name) => {
                  setOpen(false);
                  go(name);
                }}
              />
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}
