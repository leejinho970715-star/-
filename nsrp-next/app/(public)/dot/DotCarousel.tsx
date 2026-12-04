"use client";

import { useI18n } from "@/lib/i18n/client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import type { LineGroup } from "@/types/railway";

const trainCategoryIcons = new Map([
  ["기관차", "locomotive"],
  ["고속철도", "high-speed"],
  ["디젤 · 전기동차", "multiple-unit"],
  ["객차", "passenger-coach"],
  ["화물열차", "freight-train"],
  ["보선차량", "maintenance-train"],
]);

const railAuthorityIcons = new Map([
  ["공단기관차", "kr-locomotive"],
  ["공단화물열차", "kr-freight"],
  ["공단보선열차", "kr-maintenance"],
]);

const categoryIconsByGroup = new Map([
  ["기차", trainCategoryIcons],
  ["국가철도공단", railAuthorityIcons],
]);

const animStyles = `
  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(40px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes slideInLeft {
    from { opacity: 0; transform: translateX(-40px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  .slide-in-right .list { animation: slideInRight 0.35s ease; }
  .slide-in-left  .list { animation: slideInLeft  0.35s ease; }
  @media (prefers-reduced-motion: reduce) {
    .slide-in-right .list, .slide-in-left .list { animation: none; }
  }
`;

function GroupList({ group }: { group: LineGroup }) {
  const { href, t } = useI18n();
  const categoryIcons = categoryIconsByGroup.get(group.type);
  return (
    <div className="rail-catalog__group">
      <h3>{t(group.type)}</h3>
      <ul className="list">
        {group.lines.map((line) => {
          const categoryIcon = categoryIcons?.get(line.trainLineName.trim());
          return (
            <li key={line.trainLineId}>
              <Link href={href(`/dot/${line.trainLineId}`)}>
                {line.logoPath ? (
                  <img
                    src={line.logoPath}
                    alt=""
                    style={{
                      "--logo-scale": line.logoScale / 100,
                      transform: "scale(var(--logo-scale))",
                      transformOrigin: "center",
                    } as React.CSSProperties}
                  />
                ) : categoryIcon && (
                  <img
                    className="rail-catalog__train-icon"
                    src={`/images/train-categories/${categoryIcon}.webp`}
                    width={192}
                    height={192}
                    alt=""
                  />
                )}
                <span>{t(line.trainLineName)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DotCarousel({ groups }: { groups: LineGroup[] }) {
  const { t } = useI18n();
  const [countryIndex, setCountryIndex] = useState(0);
  const [animClass, setAnimClass] = useState("");
  const animTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const allGroups = useMemo(() => groups.filter((g) => g.lines.length > 0), [groups]);

  const countries = useMemo(
    () =>
      [...new Set(allGroups.map((g) => g.country))].sort((a, b) =>
        a === "한국" ? -1 : b === "한국" ? 1 : 0
      ),
    [allGroups]
  );

  const currentCountry = countries[countryIndex] ?? "한국";

  const currentGroups = useMemo(
    () => allGroups.filter((g) => g.country === currentCountry),
    [allGroups, currentCountry]
  );

  useEffect(() => () => {
    if (animTimeout.current) clearTimeout(animTimeout.current);
  }, []);

  function changeCountry(index: number, direction: "left" | "right") {
    if (animTimeout.current) clearTimeout(animTimeout.current);
    setCountryIndex(index);
    setAnimClass(direction === "right" ? "slide-in-right" : "slide-in-left");
    animTimeout.current = setTimeout(() => setAnimClass(""), 400);
  }

  const isFirst = countryIndex === 0;
  const isLast = countryIndex >= countries.length - 1;
  const hasMultiple = countries.length > 1;

  return (
    <section
      className={`rail-catalog${animClass ? ` ${animClass}` : ""}`}
    >
      <style>{animStyles}</style>
      <div className="rail-catalog__header">
        <h2>{t("철도도트")}</h2>
        <div className="rail-catalog__countries">
          <button type="button" onClick={() => changeCountry(countryIndex - 1, "left")} disabled={isFirst} aria-label={t("이전 국가")} className="rail-icon-button">
            <ChevronLeft size={20} />
          </button>
          <span aria-live="polite">{t(currentCountry)}</span>
          <button type="button" onClick={() => changeCountry(isLast ? 0 : countryIndex + 1, "right")} disabled={!hasMultiple} aria-label={isLast ? t("처음 국가로") : t("다음 국가")} className="rail-icon-button">
            {isLast ? <RotateCcw size={17} /> : <ChevronRight size={20} />}
          </button>
        </div>
      </div>

      {currentGroups.map((group) => (
        <GroupList key={group.type} group={group} />
      ))}

    </section>
  );
}
