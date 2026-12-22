import "./globals.css";
export const metadata = {
  title: "Bookmarks",
  description: "A personal library of visual references",
};
const init =
  "try{document.documentElement.dataset.theme=localStorage.getItem('appearance')||'system'}catch{}";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="f-ui" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: init }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
