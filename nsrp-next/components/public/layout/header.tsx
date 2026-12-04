"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { BrandLogo } from "./brand-logo";
import { LanguageSwitch } from "./language-switch";

const navigation = [
  ["/dot", "철도도트"],
  ["/inquiry", "제작의뢰"],
  ["/guide", "안내 규정"],
  ["/notice", "공지사항"],
  ["/introduce", "홈소개"],
] as const;

export function Header() {
  const pathname = usePathname();
  const { href, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const storedTheme = localStorage.getItem("darkmode") === "on";
    const frame = requestAnimationFrame(() => {
      setIsDark(storedTheme);
      if (storedTheme) document.body.dataset.darkmode = "on";
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  function toggleTheme() {
    const dark = !isDark;
    setIsDark(dark);
    if (dark) document.body.dataset.darkmode = "on";
    else delete document.body.dataset.darkmode;
    localStorage.setItem("darkmode", dark ? "on" : "off");
  }

  const links = navigation.map(([path, label]) => {
    const target = href(path);
    const active = pathname === target || pathname?.startsWith(`${target}/`);
    return (
      <li key={path}>
        <Link href={target} aria-current={active ? "page" : undefined} onClick={() => setMenuOpen(false)}>
          {t(label)}
        </Link>
      </li>
    );
  });

  return (
    <header className="rail-header">
      <div className="rail-header__inner">
        <Link className="rail-header__brand" href={href("/")} aria-label={t("신서울공작창")} onClick={() => setMenuOpen(false)}>
          <BrandLogo />
        </Link>
        <nav className="rail-header__nav" id="rail-menu" data-open={menuOpen} aria-label={t("주 메뉴")}>
          <ul>{links}</ul>
        </nav>
        <div className="rail-header__tools">
          <LanguageSwitch />
          <button type="button" className="rail-icon-button" aria-label={t("다크 모드")} aria-pressed={isDark} onClick={toggleTheme}>
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button" className="rail-icon-button rail-header__toggle" ref={menuButton}
            aria-label={t(menuOpen ? "메뉴 닫기" : "메뉴 열기")} aria-expanded={menuOpen}
            aria-controls="rail-menu" onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
    </header>
  );
}
