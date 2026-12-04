"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";

const shortcuts = [
  { path: "/dot", label: "철도도트", description: "노선별 차량 도트 둘러보기", icon: "train" },
  { path: "/inquiry", label: "제작의뢰", description: "철도도트 제작 문의하기", icon: "inquiry" },
  { path: "/guide", label: "안내 규정", description: "자료 이용 규정 확인하기", icon: "guide" },
  { path: "/notice", label: "공지사항", description: "사이트 소식 확인하기", icon: "notice" },
] as const;

export function HomeIntroduction() {
  const { t, href } = useI18n();
  return (
    <div className="rail-hero__copy">
      <span className="rail-hero__eyebrow">RAILWAY PIXEL ARCHIVE</span>
      <h1>{t("철도를 픽셀로 기록하다")}</h1>
      <p>{t("신서울공작창의 철도도트 아카이브에서 노선별 차량을 만나보세요.")}</p>
      <Link className="rail-primary" href={href("/dot")}>
        {t("철도도트 둘러보기")} <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </div>
  );
}

export function HomeShortcuts() {
  const { t, href } = useI18n();
  return (
    <section className="rail-explore" aria-labelledby="rail-explore-title">
      <div className="rail-explore__intro">
        <h2 id="rail-explore-title">{t("사이트 둘러보기")}</h2>
        <p>{t("노선과 차량을 찾아보고, 자료 이용 안내와 제작의뢰를 확인하세요.")}</p>
      </div>
      <nav className="rail-shortcuts" aria-label={t("빠른 메뉴")}>
        {shortcuts.map(({ path, label, description, icon }) => (
          <Link key={path} href={href(path)}>
            <img className="rail-shortcuts__icon" src={`/images/quick-actions/${icon}.webp`} width={66} height={66} decoding="async" alt="" />
            <span><strong>{t(label)}</strong><small>{t(description)}</small></span>
            <span className="rail-shortcuts__arrow"><ArrowRight size={17} aria-hidden="true" /></span>
          </Link>
        ))}
      </nav>
    </section>
  );
}

