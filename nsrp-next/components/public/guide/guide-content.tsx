"use client";

import { useI18n, LocalizedContent } from "@/lib/i18n/client";

import { useQuery } from "@tanstack/react-query";
import { publicResource } from "@/lib/pages-preview";

interface GuideDocument {
  board_id: number;
  title: string | null;
  content: string | null;
  updated_on: string | null;
}

function getGuideSections(text: string) {
  return text.trim().split(/\r?\n(?:[ \t]*\r?\n){2,}/).map((block) => {
    const [title, ...body] = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    return { title, body };
  });
}

export function GuideContent({ id }: { id?: string }) {
  const { t, content, locale } = useI18n();
  const { data, isLoading, isError } = useQuery<{ guide: GuideDocument | null }>({
    queryKey: ["public-guide", id ?? "latest"],
    queryFn: async () => {
      const query = id ? `?${new URLSearchParams({ id })}` : "";
      const response = await fetch(publicResource(`/api/public/guide${query}`, "guide"));
      if (!response.ok) throw new Error("Failed to fetch guide");
      return response.json();
    },
  });

  const guide = data?.guide;
  const localized = content(guide?.content);
  const sections = getGuideSections(localized.text);
  const hasSections = sections.every(({ title, body }) =>
    /^[（(].+[)）]$/.test(title) && body.length > 0 && body.every((line) => line.startsWith("- ")),
  );

  return (
    <section className="page guide-page">
      <h2>{t("안내 규정")}</h2>
      {isLoading ? (
        <p style={{ padding: "40px 0" }}>{t("로딩 중...")}</p>
      ) : isError ? (
        <p role="alert" style={{ padding: "40px 0" }}>{t("안내규정을 불러오지 못했습니다.")}</p>
      ) : !guide ? (
        <p style={{ padding: "40px 0" }}>{t("등록된 안내규정이 없습니다.")}</p>
      ) : (
        <article className="rail-guide">
          {hasSections ? (
            <>
              {localized.isOriginal && <p className="translation-note" lang="ja">{t("원문 안내")}</p>}
              <div lang={localized.isOriginal ? "ko" : locale}>
                {sections.map(({ title, body }) => (
                  <section className="rail-guide__section" key={title}>
                    <h3>{title.slice(1, -1)}</h3>
                    <ul>{body.map((line, index) => <li key={`${index}-${line}`}>{line.slice(2)}</li>)}</ul>
                  </section>
                ))}
              </div>
            </>
          ) : <LocalizedContent text={guide.content} />}
          {guide.updated_on && (
            <p className="rail-guide__date">
              {t("최종 수정일:")} <time dateTime={guide.updated_on}>{guide.updated_on.replaceAll("-", ".")}</time>
            </p>
          )}
        </article>
      )}
    </section>
  );
}
