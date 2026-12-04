"use client";

import { useI18n } from "@/lib/i18n/client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { publicResource } from "../../../lib/pages-preview.js";
import { BrandLogo } from "./brand-logo";
import brandStyles from "./brand-logo.module.css";
import {
  DEFAULT_TITLE_LINKS,
  type TitleLinkSetting,
} from "@/lib/title-links";

const LINK_ICON_CLASSES: Record<string, string> = {
  twitter: "fab fa-twitter",
  instagram: "fab fa-instagram",
};

export function scrollFooterIntoView(footer: HTMLElement | null) {
  footer?.scrollIntoView({ behavior: "smooth", block: "end" });
}

function handleEmptyLink(e: MouseEvent<HTMLAnchorElement>, href: string) {
  if (!href || href === "#") {
    e.preventDefault();
  }
}

export function TitleLinkIcons({ links }: { links: TitleLinkSetting[] }) {
  const { t, href: pageHref } = useI18n();
  return (
    <ul className="title-link-icons">
      {links
        .filter((link) => link.enabled)
        .map((link) => {
          const href = link.href.trim() || "#";
          const isExternal = href !== "#" && !href.startsWith("/");

          return (
            <li key={link.key} className="title-link-item">
              <a
                href={pageHref(href)}
                aria-label={t(link.label)}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                onClick={(event) => handleEmptyLink(event, href)}
              >
                {link.iconUrl ? (
                  <img src={link.iconUrl} alt="" aria-hidden="true" />
                ) : link.key === "blog" ? (
                  <p>blog</p>
                ) : (
                  <i
                    className={LINK_ICON_CLASSES[link.key] ?? "fas fa-link"}
                    aria-hidden="true"
                  />
                )}
              </a>
            </li>
          );
        })}
    </ul>
  );
}

export function Footer() {
  const { t } = useI18n();
  const [showTopbar, setShowTopbar] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const [titleLinks, setTitleLinks] = useState<TitleLinkSetting[]>(DEFAULT_TITLE_LINKS);
  const footerRef = useRef<HTMLElement>(null);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = Math.ceil(window.scrollY);
      setShowTopbar(scrollTop > 300);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let ignore = false;

    const fetchTitleLinks = async () => {
      try {
        const res = await fetch(publicResource("/api/public/title-links", "title-links"), { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!ignore && Array.isArray(data.links)) {
          setTitleLinks(data.links);
        }
      } catch (error) {
        console.error("Failed to fetch title links:", error);
      }
    };

    fetchTitleLinks();

    return () => {
      ignore = true;
    };
  }, []);

  const scrollToTop = (e: MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToBottom = () => {
    scrollFooterIntoView(footerRef.current);
  };

  return (
    <>
      <footer ref={footerRef}>
        <p className={`footer-logo ${brandStyles.logo}`}>
          <a href="#" aria-label="신서울공작창"><BrandLogo /></a>
        </p>
        <address>
          Copyright ⓒ {currentYear} 김진운 All rights reserved. <br />
          &copy; Design &amp; Publishing By 이은규 | Developed By 이태랑
        </address>

        <TitleLinkIcons links={titleLinks} />
      </footer>

      <aside
        className={`topbar${showTopbar ? " is-visible" : ""}`}
        onClick={scrollToTop}
      >
        <p>
          <a href="#" aria-label={t("맨 위로")}>
            <ArrowUp size={18} aria-hidden="true" />
          </a>
        </p>
      </aside>

      {!footerInView && (
        <aside className="underbar">
          <p>
            <button type="button" onClick={scrollToBottom} aria-label={t("맨 아래로")}>
              <ArrowDown size={18} aria-hidden="true" />
            </button>
          </p>
        </aside>
      )}
    </>
  );
}
