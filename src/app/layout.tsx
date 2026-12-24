import { Toaster } from "sonner";
import "./globals.css";
export const metadata = {
  title: "Bookmarks",
  description: "A personal library of visual references",
};
const init =
  "try{document.documentElement.dataset.theme=localStorage.getItem('appearance')||'system';document.documentElement.dataset.density=localStorage.getItem('grid-density')||'Standard'}catch{}";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="f-ui" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: init }} />
      </head>
      <body>
        {children}
        <Toaster
          position="bottom-center"
          visibleToasts={1}
          offset={20}
          mobileOffset={12}
        />
      </body>
    </html>
  );
}
