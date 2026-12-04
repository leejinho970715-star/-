"use client";

import { useI18n } from "@/lib/i18n/client";

import { Suspense } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { BoardListItem, PaginationInfo } from "@/types/board";
import styles from "../inquiry/inquiry.module.css";
import { isPagesPreview, publicResource } from "@/lib/pages-preview";

function NoticeContent() {
  const { href, t, dateLocale, content, locale } = useI18n();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pageNo = Math.max(1, parseInt(searchParams.get("pageNo") || "1", 10) || 1);
  const searchKind = searchParams.get("searchKind") || "title";
  const search = searchParams.get("search") || "";

  const { data, isLoading } = useQuery<{
    list: BoardListItem[];
    pagination: PaginationInfo;
  }>({
    queryKey: ["public-boards", "list", pageNo, searchKind, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        pageNo: pageNo.toString(),
        searchKind,
        search,
      });
      const response = await fetch(publicResource(`/api/public/boards?${params}`, "notices"));
      if (!response.ok) throw new Error("Failed to fetch boards");
      if (isPagesPreview) {
        const { list } = await response.json() as { list: BoardListItem[] };
        const filtered = list.filter((item) => !search || item.title?.toLowerCase().includes(search.toLowerCase()));
        const pageSize = 10;
        return {
          list: filtered.slice((pageNo - 1) * pageSize, pageNo * pageSize),
          pagination: { totalRecordCount: filtered.length, totalPageCount: Math.ceil(filtered.length / pageSize) },
        };
      }
      return response.json();
    },
  });

  const listHref = (nextPage: number) => {
    const params = new URLSearchParams({ pageNo: String(nextPage), searchKind });
    if (search) params.set("search", search);
    return `/notice?${params}`;
  };

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const newSearch = String(new FormData(e.currentTarget).get("search") || "").trim();
    const params = new URLSearchParams({ pageNo: "1", searchKind: "title" });
    if (newSearch) params.set("search", newSearch);
    router.push(href(`/notice?${params}`));
  };

  if (isLoading) {
    return (
      <section className={`page notice-page ${styles.inquiryPage}`}>
        <div className={styles.headingRow}>
          <h2>{t("공지사항")}</h2>
        </div>
        <p className={styles.loading}>{t("로딩 중...")}</p>
      </section>
    );
  }

  const { list = [], pagination } = data || {};
  const totalPages = pagination?.totalPageCount || 1;

  return (
    <section className={`page notice-page ${styles.inquiryPage}`}>
      <div className={styles.headingRow}>
        <h2>{t("공지사항")}</h2>
      </div>

      <div className={styles.listTools}>
        <span>{t("총 {count}개의 게시물이 있습니다.", { count: pagination?.totalRecordCount || 0 })}</span>
        <form onSubmit={handleSearch}>
          <input type="search" name="search" defaultValue={search} placeholder={t("제목 검색")} />
          <button type="submit"><Search aria-hidden="true" size={17} /> {t("검색")}</button>
        </form>
      </div>
      {list.some((item) => content(item.title).isOriginal) && <p className="translation-note" lang="ja">{t("원문 안내")}</p>}
      <div className={styles.tableScroll}>
        <table className={`${styles.inquiryList} ${styles.noticeList}`}>
          <thead><tr><th style={{ width: "60%" }}>{t("제목")}</th><th style={{ width: "18%" }}>{t("작성자")}</th><th style={{ width: "22%" }}>{t("게시일")}</th></tr></thead>
          <tbody>
            {list.length ? list.map((item) => (
              <tr key={item.board_id}>
                <td>
                  <Link className="notice-title-link" style={{ fontWeight: 700 }} href={href(`/notice/${item.board_id}`)}>
                    {item.is_pinned && (
                      <img src="/images/icons/pinned.png" alt="" aria-hidden="true" width={16} height={16} className="notice-pin-icon" />
                    )}
                    <span lang={content(item.title).isOriginal ? "ko" : locale}>{t(item.title || "")}</span>
                  </Link>
                </td>
                <td className="center">{item.reg_id}</td>
                <td className="center">
                  {item.reg_dt ? new Date(item.reg_dt).toLocaleDateString(dateLocale) : ""}
                </td>
              </tr>
            )) : <tr><td colSpan={3} className="center">{t("게시물이 없습니다.")}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className={styles.pagination}>
        <button type="button" disabled={pageNo <= 1} onClick={() => router.push(href(listHref(pageNo - 1)))}>{t("이전")}</button>
        <span>{pageNo} / {totalPages}</span>
        <button type="button" disabled={pageNo >= totalPages} onClick={() => router.push(href(listHref(pageNo + 1)))}>{t("다음")}</button>
      </div>
      <div className={styles.listFooter}>
        <button type="button" onClick={() => router.push(href("/notice"))}>{t("목록")}</button>
      </div>
    </section>
  );
}

export default function NoticePage() {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={
        <section className={`page notice-page ${styles.inquiryPage}`}>
          <div className={styles.headingRow}>
            <h2>{t("공지사항")}</h2>
          </div>
          <p className={styles.loading}>{t("로딩 중...")}</p>
        </section>
      }
    >
      <NoticeContent />
    </Suspense>
  );
}
