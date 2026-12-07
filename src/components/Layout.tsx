import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import TopBar from "./TopBar";
import Header from "./Header";
import Drawer from "./Drawer";
import TrustStrip from "./TrustStrip";
import Footer from "./Footer";

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as Element | null;
      const a = target?.closest("a") ?? null;
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//") || a.getAttribute("target") === "_blank") return;
      e.preventDefault();
      navigate(href);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [navigate]);

  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [location.pathname, location.search]);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Header onMenu={() => setMenu(true)} />
      <Drawer open={menu} onClose={() => setMenu(false)} />
      <div className="flex-1">{children}</div>
      <TrustStrip />
      <Footer />
    </div>
  );
}
