"use client";

import { useI18n } from "@/lib/i18n/client";

import { Download, Pencil, Trash2, X } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { INQUIRY_STATUS_LABELS } from "@/lib/inquiry";
import type { InquiryDetail, InquiryStatus } from "@/types/board";
import styles from "../inquiry.module.css";

const statusClass: Record<InquiryStatus, string> = {
  pending: styles.statusPending,
  repair: styles.statusRepair,
  rejected: styles.statusRejected,
  on_hold: styles.statusOnHold,
};

export default function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { t, href, dateLocale } = useI18n();
  const { id } = use(params);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<{ name: string; url: string } | null>(null);

  const { data: detail, error, refetch } = useQuery<InquiryDetail>({
    queryKey: ["public-inquiry", id],
    queryFn: async () => {
      const response = await fetch(`/api/public/inquiry/${id}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "제작의뢰를 불러오지 못했습니다.");
      return data;
    },
    retry: false,
  });

  const submitComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const response = await fetch(`/api/public/inquiry/${id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nickname: formData.get("nickname"),
        password: formData.get("password"),
        content: formData.get("content"),
      }),
    });
    const result = await response.json();
    setIsSaving(false);
    if (!response.ok) return alert(t(result.error || "댓글 등록에 실패했습니다."));
    form.reset();
    await refetch();
  };

  const updateComment = async (event: React.FormEvent<HTMLFormElement>, commentId: number) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const response = await fetch(`/api/public/inquiry/${id}/comments/${commentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: formData.get("password"), content: formData.get("content") }),
    });
    const result = await response.json();
    if (!response.ok) return alert(t(result.error || "댓글 수정에 실패했습니다."));
    setEditingId(null);
    await refetch();
  };

  const deleteComment = async (commentId: number) => {
    const password = prompt(t("댓글 비밀번호를 입력해주세요."));
    if (!password) return;
    if (!confirm(t("댓글을 삭제하시겠습니까?"))) return;
    const response = await fetch(`/api/public/inquiry/${id}/comments/${commentId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const result = await response.json();
    if (!response.ok) return alert(t(result.error || "댓글 삭제에 실패했습니다."));
    await refetch();
  };

  if (error) {
    return <section className={`page ${styles.inquiryPage}`}><h2>{t("제작의뢰")}</h2><p className={styles.errorState}>{t(error.message)}</p><div className={styles.centerAction}><Link href={href("/inquiry/find")}>{t("작성한 글 찾기")}</Link></div></section>;
  }
  if (!detail) return <section className={`page ${styles.inquiryPage}`}><h2>{t("제작의뢰")}</h2><p className={styles.loading}>{t("로딩 중...")}</p></section>;

  return (
    <section className={`page ${styles.inquiryPage}`}>
      <h2>{t("제작의뢰")}</h2>
      <article className={styles.detailArticle}>
        <h3>{detail.title}</h3>
        <div className={styles.detailMeta}>
          <span>{t("작성자:")} {detail.authorName}</span>
          <span>{new Date(detail.regDt).toLocaleString(dateLocale)}</span>
          <strong className={statusClass[detail.status]}>{t(INQUIRY_STATUS_LABELS[detail.status])}</strong>
        </div>
        <div className={styles.detailContent}>{detail.content}</div>

        {detail.attachments.length > 0 && (
          <div className={styles.attachments}>
            <h4>{t("첨부파일")}</h4>
            <ul>
              {detail.attachments.map((attachment) => {
                const name = attachment.fileName || attachment.file_name || "첨부파일";
                const url = attachment.publicUrl || attachment.public_url || "";
                const downloadUrl = attachment.downloadUrl || attachment.download_url || url;
                const isImage = /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name);
                return (
                  <li key={attachment.attachId || attachment.attach_id}>
                    {isImage && url && <button type="button" className={styles.attachmentPreview} onClick={() => setSelectedImage({ name, url })}><img src={url} alt={name} /></button>}
                    <span>{name}</span>
                    <a href={downloadUrl} download={name} aria-label={t("{name} 다운로드", { name: name })} title={t("다운로드")}><Download aria-hidden="true" size={18} /></a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </article>

      <section className={styles.comments} aria-labelledby="comments-title">
        <h3 id="comments-title">{t("댓글")}</h3>
        <ul>
          {detail.comments.map((comment) => (
            <li key={comment.commentId}>
              {editingId === comment.commentId ? (
                <form className={styles.editCommentForm} onSubmit={(event) => updateComment(event, comment.commentId)}>
                  <textarea name="content" defaultValue={comment.content} required maxLength={2000} />
                  <input type="password" name="password" required placeholder={t("댓글 비밀번호")} />
                  <button type="submit">{t("저장")}</button>
                  <button type="button" onClick={() => setEditingId(null)}>{t("취소")}</button>
                </form>
              ) : (
                <>
                  <strong>{comment.isAdmin ? t("관리자") : comment.nickname}</strong>
                  <p>{comment.content}</p>
                  <time>{new Date(comment.createdAt).toLocaleString(dateLocale)}</time>
                  {!comment.isAdmin && <div className={styles.commentActions}>
                    <button type="button" onClick={() => setEditingId(comment.commentId)} aria-label={t("댓글 수정")} title={t("수정")}><Pencil aria-hidden="true" size={16} /></button>
                    <button type="button" onClick={() => void deleteComment(comment.commentId)} aria-label={t("댓글 삭제")} title={t("삭제")}><Trash2 aria-hidden="true" size={16} /></button>
                  </div>}
                </>
              )}
            </li>
          ))}
        </ul>

        <form className={styles.commentForm} onSubmit={submitComment}>
          <div>
            <input name="nickname" required maxLength={50} placeholder={t("익명 닉네임")} />
            <input type="password" name="password" required minLength={4} maxLength={100} placeholder={t("비밀번호")} />
          </div>
          <textarea name="content" required maxLength={2000} placeholder={t("댓글을 입력하세요")} />
          <button type="submit" disabled={isSaving}>{isSaving ? t("등록 중...") : t("등록")}</button>
        </form>
      </section>

      <div className={styles.centerAction}><Link href={href("/inquiry/find")}>{t("목록")}</Link></div>

      {selectedImage && <div role="dialog" aria-modal="true" aria-label={t("{name} 미리보기", { name: selectedImage.name })} className={styles.modal} onClick={() => setSelectedImage(null)}>
        <div className={styles.modalBody} onClick={(event) => event.stopPropagation()}>
          <img src={selectedImage.url} alt={selectedImage.name} />
          <button type="button" onClick={() => setSelectedImage(null)} aria-label={t("미리보기 닫기")} title={t("닫기")}><X aria-hidden="true" /></button>
        </div>
      </div>}
    </section>
  );
}
