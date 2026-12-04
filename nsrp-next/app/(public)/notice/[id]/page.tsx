"use client";

import { useI18n, LocalizedContent } from "@/lib/i18n/client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { BoardDetail } from "@/types/board";
import { publicResource } from "@/lib/pages-preview";

export default function NoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { t, dateLocale, href } = useI18n();
  const { id } = use(params);
  const router = useRouter();

  const { data, isLoading } = useQuery<BoardDetail>({
    queryKey: ["public-board", "detail", id],
    queryFn: async () => {
      const response = await fetch(publicResource(`/api/public/boards/${id}`, `notice-${id}`));
      if (!response.ok) throw new Error("Failed to fetch board detail");
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <>
        <section className="page notice-page">
          <h2> {t("공지사항")} </h2>
          <p style={{ textAlign: "center", padding: "50px 0" }}>{t("로딩 중...")}</p>
        </section>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <section className="page notice-page">
          <h2> {t("공지사항")} </h2>
          <p style={{ textAlign: "center", padding: "50px 0" }}>
            {t("게시글을 찾을 수 없습니다.")}
          </p>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="page notice-page">
        <h2> {t("공지사항")} </h2>

        <hr className="hr1" />

        <div style={{ marginBottom: "20px" }}>
          <h3 className="notice-detail-title" style={{ fontSize: "24px", marginBottom: "10px" }}>
            {data.is_pinned && <img src="/images/icons/pinned.png" alt="" aria-hidden="true" width={16} height={16} className="notice-pin-icon" />}
            <span>{t(data.title || "")}</span>
          </h3>
          <div
            className="notice-meta"
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "10px 0",
              borderTop: "2px solid #333",
              borderBottom: "1px solid #ddd",
              fontSize: "14px",
              color: "#666",
            }}
          >
            <span>{t("작성자:")} {data.reg_id}</span>
            <span>
              {t("작성일:")} {data.reg_dt ? new Date(data.reg_dt).toLocaleDateString(dateLocale) : ""} {t("| 조회수:")} {data.views}
            </span>
          </div>
        </div>

        <div
          style={{
            minHeight: "300px",
            padding: "20px",
            lineHeight: "1.8",
          }}
        >
          <LocalizedContent text={data.content} html />
        </div>

        {data.attachments && data.attachments.length > 0 && (
          <div className="notice-attachments" style={{ marginTop: "30px", padding: "20px", backgroundColor: "#f9f9f9" }}>
            <h4 style={{ marginBottom: "10px" }}>{t("첨부파일")}</h4>
            <ul>
              {data.attachments.map((attachment) => (
                <li
                  key={attachment.attach_id ?? attachment.attachId}
                  style={{ marginBottom: "5px" }}
                >
                  <a
                    href={
                      attachment.download_url ??
                      attachment.downloadUrl ??
                      attachment.public_url ??
                      attachment.publicUrl
                    }
                    download={attachment.file_name ?? attachment.fileName}
                    style={{ color: "#0066cc", textDecoration: "underline" }}
                  >
                    {attachment.file_name ?? attachment.fileName}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ marginTop: "30px", textAlign: "center" }}>
          <input
            type="button"
            value={t("목록")}
            className="greylist"
            onClick={() => router.push(href("/notice"))}
            style={{ padding: "10px 30px", cursor: "pointer" }}
          />
        </div>
      </section>
    </>
  );
}
