import { useLayoutEffect, useRef } from "react";
import {
  House,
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
type NavProps = { page: string; go: (name: string) => void };
function Links({ page, go }: NavProps) {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const current =
      scroller.current?.querySelector<HTMLElement>("[aria-current]");
    current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [page]);
  function section([group, items]: [string, string[]]) {
    return (
      <div key={group} role="group" aria-label={group}>
        {group !== "More" && <p className="f-meta">{group}</p>}
        {items.map((name) => {
          const Icon = icons[name];
          return (
            <button
              key={name}
              className="f-nav"
              aria-current={page === name ? "page" : undefined}
              onClick={() => go(name)}
            >
              <Icon />
              {name}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <nav aria-label="Library navigation">
      <div className="nav-scroll" ref={scroller}>
        {Object.entries(groups)
          .filter(([group]) => group !== "More")
          .map(section)}
      </div>
      {section(["More", groups.More])}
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
}: NavProps & {
  open: boolean;
  setOpen: (open: boolean) => void;
  trigger: React.RefObject<HTMLButtonElement | null>;
  collapsed: boolean;
}) {
  return (
    <>
      <aside className="f-rail" hidden={collapsed}>
        <Links page={page} go={go} />
      </aside>
      <Drawer.Root swipeDirection="left" open={open} onOpenChange={setOpen}>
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
