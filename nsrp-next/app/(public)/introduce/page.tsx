"use client";

import { useI18n, LocalizedContent } from "@/lib/i18n/client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import introDefaults from "@/lib/intro-content.json";
import { publicResource } from "@/lib/pages-preview";

const siteFeatures = [
  { label: "철도도트", href: "/dot", icon: "train", description: "노선과 운영사별로 차량을 찾아보고, 차량 도트와 편성 정보를 살펴보세요." },
  { label: "제작의뢰", href: "/inquiry", icon: "inquiry", description: "원하는 차량과 참고 자료를 담아 제작을 문의하고, 작성한 글을 다시 확인할 수 있습니다." },
  { label: "안내 규정", href: "/guide", icon: "guide", description: "철도도트 자료를 사용하기 전에 이용 규정을 확인해 주세요." },
  { label: "공지사항", href: "/notice", icon: "notice", description: "사이트 운영 소식과 새로 올라온 공지를 확인해 보세요." },
] as const;

interface IntroData {
  siteIntro: string;
  siteIntroPhotoPath: string | null;
  staffIntro: string;
  contributors: string;
}

export default function IntroducePage() {
  const { t, href, content, locale } = useI18n();
  const [activeSection, setActiveSection] = useState<"home" | "introduce">("home");
  const [introData, setIntroData] = useState<IntroData | null>(null);

  useEffect(() => {
    const fetchIntroData = async () => {
      try {
        const response = await fetch(publicResource("/api/public/info", "info"));
        if (response.ok) {
          const data = await response.json();
          setIntroData(data);
        }
      } catch (error) {
        console.error("Failed to fetch intro data:", error);
      }
    };
    fetchIntroData();
  }, []);

  const siteIntro = (introData?.siteIntro?.trim() || introDefaults.siteIntro).split(/\r?\n+/);
  const uploadedPhoto = introData?.siteIntroPhotoPath;
  const originalPhotoName = introDefaults.siteIntroPhotoPath.split("/").pop();
  const usesOriginalPhoto = !uploadedPhoto || uploadedPhoto.split("/").pop() === originalPhotoName;
  const staffIntro = content(introData?.staffIntro?.trim() || introDefaults.staffIntro);
  const contributors = (introData?.contributors?.trim() || introDefaults.contributors)
    .split(/[,，、\n]+/)
    .map((name) => name.trim())
    .filter(Boolean);

  return (
    <div className="rail-introduction">
      <nav className="rail-introduction__nav" aria-label={t("홈소개")}>
        <button type="button" aria-pressed={activeSection === "home"} onClick={() => setActiveSection("home")}>
          {t("홈페이지 소개")}
        </button>
        <button type="button" aria-pressed={activeSection === "introduce"} onClick={() => setActiveSection("introduce")}>
          {t("운영진 소개")}
        </button>
      </nav>

      <section
        id="home"
        className="rail-about"
        aria-labelledby="site-intro-title"
        hidden={activeSection !== "home"}
      >
        <div className="rail-about__hero">
          <div className="rail-about__copy">
            <h1 id="site-intro-title">{t("신서울공작창")}</h1>
            {siteIntro.map((paragraph, index) => (
              <p key={`${index}-${paragraph}`} className={index === 0 ? "rail-about__lead" : undefined}>
                <LocalizedContent text={paragraph} />
              </p>
            ))}
            <Link className="rail-primary rail-about__action" href={href("/dot")}>
              {t("철도도트 둘러보기")} <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <figure className="rail-about__photo-frame">
            <img
              className="rail-about__photo"
              src={usesOriginalPhoto ? "/images/site-intro-trains.webp" : uploadedPhoto}
              alt={t("홈페이지 소개 철도 사진")}
              width={usesOriginalPhoto ? 1362 : undefined}
              height={usesOriginalPhoto ? 924 : undefined}
            />
          </figure>
        </div>
        <div className="rail-about__features">
          <h2>{t("사이트 이용 안내")}</h2>
          <ul>
            {siteFeatures.map((feature) => (
              <li key={feature.href}>
                <Link href={href(feature.href)}>
                  <img src={`/images/quick-actions/${feature.icon}.webp`} width={54} height={54} alt="" loading="lazy" />
                  <span>
                    <strong>{t(feature.label)}</strong>
                    <small>{t(feature.description)}</small>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="introduce"
        className="rail-team"
        aria-labelledby="staff-intro-title"
        hidden={activeSection !== "introduce"}
      >
        <div className="rail-team__hero">
          <div className="rail-team__copy">
            <h1 id="staff-intro-title">{t("운영진 소개")}</h1>
            <ul className="rail-team__people" lang={staffIntro.isOriginal ? "ko" : locale}>
              {staffIntro.text.split(/\r?\n/).filter((line) => line.trim()).map((line, index) => {
                const match = line.trim().match(/^([^:：]+)[:：]\s*(.+)$/);
                return (
                  <li key={`${index}-${line}`}>
                    <strong>{match ? match[1].trim() : line.trim()}</strong>
                    {match && <span>{match[2]}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
          <img
            className="rail-team__photo"
            src="/images/team-rail-workshop.webp"
            alt={t("모형 열차와 철도 도트 작업 화면이 놓인 작업실")}
            width={1200}
            height={900}
            loading="lazy"
          />
        </div>
        {contributors.length > 0 && (
          <section className="rail-team__contributors" aria-labelledby="contributors-title">
            <h2 id="contributors-title">{t("도움주신 분들")}</h2>
            <ul>
              {contributors.map((name, index) => <li key={`${index}-${name}`}>{name}</li>)}
            </ul>
          </section>
        )}
      </section>
    </div>
  );
}
