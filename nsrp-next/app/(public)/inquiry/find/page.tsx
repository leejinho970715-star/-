"use client";

import { useI18n } from "@/lib/i18n/client";

import { ArrowLeft, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { INQUIRY_STATUS_LABELS } from "@/lib/inquiry";
import { clearInquiryQueryCache } from "@/lib/inquiry-query-cache";
import type { InquiryListItem, InquiryStatus } from "@/types/board";
import styles from "../inquiry.module.css";

interface InquiryListResponse {
  list: InquiryListItem[];
  pagination: { page: number; total: number; totalPages: number };
}

const statusClass: Record<InquiryStatus, string> = {
  pending: styles.statusPending,
  repair: styles.statusRepair,
  rejected: styles.statusRejected,
  on_hold: styles.statusOnHold,
};

export default function InquiryFindPage() {
  const { t, href, dateLocale } = useI18n();
  const queryClient = useQueryClient();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loginError, setLoginError] = useState("");
  const errorDialogRef = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<InquiryListResponse | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const loadEntries = async (nextPage = page, nextSearch = search) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage) });
      if (nextSearch) params.set("search", nextSearch);
      const response = await fetch(`/api/public/inquiry/entries?${params}`, { cache: "no-store" });
      if (response.status === 401) {
        setIsAuthorized(false);
        setData(null);
        return;
      }
      if (!response.ok) throw new Error("목록을 불러오지 못했습니다.");
      setData(await response.json());
      setIsAuthorized(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "목록을 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(() => loadEntries(1, ""));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loginError) errorDialogRef.current?.showModal();
  }, [loginError]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/public/inquiry/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: formData.get("authorName"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setLoginError(result.error || "글을 찾을 수 없습니다.");
        return;
      }
      await clearInquiryQueryCache(queryClient);
      setPage(1);
      setSearch("");
      await loadEntries(1, "");
    } catch {
      setError("글을 찾는 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/public/inquiry/auth", { method: "DELETE" });
    await clearInquiryQueryCache(queryClient);
    setData(null);
    setIsAuthorized(false);
    setError("");
  };

  return (
    <section className={`page ${styles.inquiryPage}`}>
      <div className={styles.headingRow}>
        <h2>{t("작성한 글 찾기")}</h2>
        <Link href={href("/inquiry")} className={styles.findLink}><ArrowLeft aria-hidden="true" size={20} /> {t("이전 화면")}</Link>
      </div>

      {isAuthorized === false && (
        <div className={styles.loginArea}>
          <img src="/images/warning.png" alt="" aria-hidden="true" width={76} height={76} className={styles.warningIcon} />
          <p>{t("- 제작의뢰 글 작성 시 설정한 임시 비밀번호를 통해서만 본인 글 조회 및 수정이 가능합니다")}</p>
          <p>{t("- 제작의뢰 글 작성 시 설정한 임시 비밀번호를 분실했을 경우, 비밀번호 찾기 지원이 불가하오니 임시 비밀번호 관리에 유의해 주시기 바랍니다.")}</p>
          <form onSubmit={handleLogin} className={styles.loginForm}>
            <label>{t("작성자명")}<input name="authorName" required maxLength={50} autoComplete="username" /></label>
            <label>{t("비밀번호")}<input type="password" name="password" required minLength={4} maxLength={100} autoComplete="current-password" /></label>
            <button type="submit" disabled={isLoading}><Search aria-hidden="true" size={18} /> {isLoading ? t("검색 중...") : t("검색")}</button>
          </form>
          {error && <p role="alert" className={styles.error}>{t(error)}</p>}
        </div>
      )}

      {isAuthorized === true && (
        <>
          <div className={styles.listTools}>
            <span>{t("총 {count}개의 게시물이 있습니다.", { count: data?.pagination.total || 0 })}</span>
            <form onSubmit={(event) => {
              event.preventDefault();
              const value = String(new FormData(event.currentTarget).get("search") || "").trim();
              setSearch(value);
              setPage(1);
              void loadEntries(1, value);
            }}>
              <input type="search" name="search" defaultValue={search} placeholder={t("제목 검색")} />
              <button type="submit"><Search aria-hidden="true" size={17} /> {t("검색")}</button>
            </form>
          </div>
          <div className={styles.tableScroll}>
            <table className={styles.inquiryList}>
              <thead><tr><th>{t("번호")}</th><th>{t("제목")}</th><th>{t("작성자")}</th><th>{t("게시일")}</th><th>{t("상태")}</th></tr></thead>
              <tbody>
                {data?.list.length ? data.list.map((item) => (
                  <tr key={item.boardId}>
                    <td className="center">{item.boardId}</td>
                    <td><Link href={href(`/inquiry/${item.boardId}`)}>{item.title}</Link></td>
                    <td className="center">{item.authorName}</td>
                    <td className="center">{new Date(item.regDt).toLocaleDateString(dateLocale)}</td>
                    <td className={`center ${statusClass[item.status]}`}>{t(INQUIRY_STATUS_LABELS[item.status])}</td>
                  </tr>
                )) : <tr><td colSpan={5} className="center">{t("작성한 글이 없습니다.")}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className={styles.pagination}>
            <button type="button" disabled={page <= 1 || isLoading} onClick={() => {
              const next = page - 1; setPage(next); void loadEntries(next, search);
            }}>{t("이전")}</button>
            <span>{page} / {data?.pagination.totalPages || 1}</span>
            <button type="button" disabled={page >= (data?.pagination.totalPages || 1) || isLoading} onClick={() => {
              const next = page + 1; setPage(next); void loadEntries(next, search);
            }}>{t("다음")}</button>
          </div>
          <div className={styles.listFooter}><button type="button" onClick={handleLogout}>{t("다른 글 찾기")}</button></div>
        </>
      )}

      {isAuthorized === null && <p className={styles.loading}>{t("로딩 중...")}</p>}
      <dialog ref={errorDialogRef} className={styles.errorDialog} aria-labelledby="inquiry-error-title" aria-describedby="inquiry-error-message" onClose={() => setLoginError("")}>
        <h3 id="inquiry-error-title">{t("글 조회 실패")}</h3>
        <p id="inquiry-error-message">{t(loginError)}</p>
        <form method="dialog"><button type="submit">{t("확인")}</button></form>
      </dialog>
    </section>
  );
}
