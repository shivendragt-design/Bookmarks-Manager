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
} from "lucide-react";
import { groups } from "./data";
const icons: Record<string, typeof House> = {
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
export default function Navigation({
  page,
  go,
}: {
  page: string;
  go: (s: string) => void;
}) {
  return (
    <aside className="f-rail">
      <nav aria-label="Library navigation">
        {Object.entries(groups).map(([group, items]) => (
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
        ))}
      </nav>
    </aside>
  );
}
