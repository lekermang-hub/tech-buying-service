import { useEffect, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { AtomBadge, AtomPage } from "@/atom/design";
import { RELISEII_NAV } from "@/atom/commercial/catalog";
import "@/atom/commercial/commercial.css";

export function AtomCommercialShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    const previous = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    const href = previous?.getAttribute("href") ?? "/manifest.json";
    let link = previous;
    if (!link) {
      link = document.createElement("link");
      link.rel = "manifest";
      document.head.appendChild(link);
    }
    link.href = "/atom-manifest.json";
    document.title = title;
    return () => {
      if (link) link.href = href;
    };
  }, [title]);

  return (
    <AtomPage className="atom-commercial">
      <div className="atom-commercial__wrap">
        <nav className="atom-commercial__nav" aria-label="ATOM">
          <Link to="/reliseii">
            <AtomBadge>ATOM</AtomBadge>
          </Link>
          <div className="atom-commercial__nav-links">
            {RELISEII_NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === "/reliseii"}>
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
        {children}
      </div>
    </AtomPage>
  );
}
