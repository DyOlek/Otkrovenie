"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LANGS, type Lang } from "@/lib/books";
import { useI18n, type TKey } from "@/lib/i18n";

const NAV: { href: string; key: TKey }[] = [
  { href: "/", key: "navSanctuary" },
  { href: "/path", key: "navPath" },
  { href: "/library", key: "navLibrary" },
];

export function Header() {
  const { t, lang, setLang } = useI18n();
  const pathname = usePathname();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("lr-theme", next);
  };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="header">
      <Link href="/" className="brand">
        <span className="brand-mark">✦</span>
        <span className="brand-name">{t("appName")}</span>
      </Link>
      <nav className="nav" aria-label="Main">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className={isActive(item.href) ? "nav-link active" : "nav-link"}>
            {t(item.key)}
          </Link>
        ))}
      </nav>
      <div className="header-tools">
        <select
          className="chip lang-select"
          value={lang}
          onChange={(e) => setLang(e.target.value as Lang)}
          aria-label={t("language")}
        >
          {LANGS.map((l) => (
            <option key={l} value={l}>
              {l.toUpperCase()}
            </option>
          ))}
        </select>
        <button className="chip" onClick={toggleTheme} aria-label={t("theme")}>
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </div>
    </header>
  );
}
