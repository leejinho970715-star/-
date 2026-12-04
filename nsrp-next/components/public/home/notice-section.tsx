"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRecentBoards } from "@/hooks/public/use-public-boards";
import { useI18n } from "@/lib/i18n/client";

export function NoticeSection() {
  const { t, href, content, locale } = useI18n();
  const { data, isLoading, isError } = useRecentBoards(5);
  const boards = data?.boards ?? [];

  return (
    <section className="rail-notices" aria-labelledby="rail-notice-heading">
      <div className="rail-notices__header">
        <h2 id="rail-notice-heading">{t("공지사항")}</h2>
        <p>{t("사이트 운영 소식과 새로 올라온 공지를 확인해 보세요.")}</p>
        <Link href={href("/notice")}>{t("전체 공지")} <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      {boards.length > 0 ? (
        <ul>
          {boards.map((board) => {
            const date = board.regDt?.slice(0, 10);
            const localizedTitle = content(board.title);
            return (
              <li key={board.boardId}>
                <Link href={href(`/notice/${board.boardId}`)}>
                  <span lang={localizedTitle.isOriginal ? "ko" : locale}>
                    {board.isPinned && <img src="/images/icons/pinned.png" alt={t("상단 고정")} width={16} height={16} />}
                    {t(board.title || "")}
                  </span>
                  {date && <time dateTime={date}>{date.replaceAll("-", ".")}</time>}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p role="status">
          {t(isLoading ? "로딩 중..." : isError ? "공지사항을 불러오지 못했습니다." : "게시물이 없습니다.")}
        </p>
      )}
    </section>
  );
}
