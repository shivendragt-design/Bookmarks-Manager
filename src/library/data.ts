import sizes from "./sizes.json";
export const design = "Design Inspiration";
export const groups = {
  Library: ["Home", "Inbox", "Favourites", "All Bookmarks"],
  Collections: [
    design,
    "Motion Design",
    "Micro Animations",
    "UI References",
    "Moodboards",
    "Websites",
    "Tools",
    "Skills",
    "Books",
    "Reading",
    "Cool Tech",
  ],
  Wishlist: ["Clothes", "Shoes", "Accessories"],
  More: ["Archive", "Trash", "Settings"],
};
export const filters = [
  "All",
  "Web",
  "Interface",
  "Branding",
  "Typography",
  "Posters",
  "Illustration",
  "Motion",
];
export type Bookmark = {
  title: string;
  kind: string;
  collection: string;
  url: string;
  size?: number[];
};
const references = [
  ["Kōro Coffee", "Branding"],
  ["Forma Architecture", "Web"],
  ["Lunar Cat", "Illustration"],
  ["Liquid Chrome", "Motion"],
  ["Pace Athletics", "Posters"],
  ["Mello Soda", "Branding"],
  ["Chair Studies", "Typography"],
  ["Elsewhere Travel", "Web"],
  ["Daisy Chain", "Illustration"],
  ["Weather Widget", "Interface"],
  ["Waveform Player", "Interface"],
  ["Neue Grafik", "Posters"],
  ["Offset Identity", "Branding"],
  ["Aurel Skincare", "Web"],
  ["Geometric Study", "Posters"],
  ["Fetch", "Illustration"],
  ["Pocket Synth", "Interface"],
  ["Blackletter Study", "Typography"],
  ["Amber Loop", "Motion"],
  ["Nook Furniture", "Web"],
  ["Wave Festival", "Typography"],
  ["Club Tennis", "Branding"],
  ["Bureau Portfolio", "Web"],
  ["Cloud Trail", "Illustration"],
  ["Daily Steps", "Interface"],
  ["Fuzzy Star", "Motion"],
  ["Ink Cellars", "Branding"],
] as const;
export const samples: Bookmark[] = references.map(([title, kind], i) => ({
  title,
  kind,
  collection: design,
  url: "/art/" + i + ".webp",
  size: sizes[i] ?? undefined,
}));
