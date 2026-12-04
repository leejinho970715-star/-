"use client";

import { useI18n } from "@/lib/i18n/client";
import { isPagesPreview, publicSiteOrigin } from "@/lib/pages-preview";

import { Paperclip, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "./inquiry.module.css";

interface PreviewFile {
  id: string;
  name: string;
  url: string | null;
  file: File;
}

export default function InquiryPage() {
  const { href, t } = useI18n();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [previewFiles, setPreviewFiles] = useState<PreviewFile[]>([]);
  const [selectedPreview, setSelectedPreview] = useState<PreviewFile | null>(null);
  const previewFilesRef = useRef<PreviewFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    previewFilesRef.current = previewFiles;
  }, [previewFiles]);

  useEffect(() => () => {
    previewFilesRef.current.forEach((file) => {
      if (file.url) URL.revokeObjectURL(file.url);
    });
  }, []);

  const syncFileInput = (files: File[]) => {
    if (!fileInputRef.current) return;
    const dataTransfer = new DataTransfer();
    files.forEach((file) => dataTransfer.items.add(file));
    fileInputRef.current.files = dataTransfer.files;
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextFiles = Array.from(event.target.files ?? []).map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
      name: file.name,
      url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      file,
    }));
    const nextPreviews = [...previewFilesRef.current, ...nextFiles];
    setPreviewFiles(nextPreviews);
    syncFileInput(nextPreviews.map((item) => item.file));
  };

  const handleRemoveFile = (id: string) => {
    const target = previewFilesRef.current.find((file) => file.id === id);
    if (target?.url) URL.revokeObjectURL(target.url);
    const remaining = previewFilesRef.current.filter((file) => file.id !== id);
    setPreviewFiles(remaining);
    setSelectedPreview((current) => current?.id === id ? null : current);
    syncFileInput(remaining.map((item) => item.file));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    if (isPagesPreview) return;
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setSubmitError("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/public/inquiry", { method: "POST", body: formData });
      const data = await response.json();
      if (response.ok) {
        router.push(href("/inquiry/find"));
      } else {
        setSubmitError(t(data.message || "제작의뢰 신청에 실패했습니다."));
      }
    } catch (error) {
      console.error("Submit error:", error);
      setSubmitError(t("제작의뢰 신청에 실패했습니다."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={`page ${styles.inquiryPage} ${styles.inquiryFormPage}`}>
      <div className={styles.headingRow}>
        <div>
          <h2>{t("제작의뢰")}</h2>
          <p>{t("철도 도트 제작을 의뢰하실 수 있습니다.")}</p>
        </div>
        <Link href={isPagesPreview ? `${publicSiteOrigin}${href("/inquiry/find")}` : href("/inquiry/find")} className={styles.findLink}>
          <Search aria-hidden="true" size={17} /> {t("작성한 글 찾기")}
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        action={isPagesPreview ? `${publicSiteOrigin}/api/public/inquiry` : "/api/public/inquiry"}
        method="post"
        encType="multipart/form-data"
      >
        <div className={styles.formFields}>
          <label className={styles.field}>
            <span>{t("익명 닉네임")}</span>
            <input type="text" name="name" maxLength={50} required placeholder={t("닉네임을 입력하세요")} />
          </label>
          <label className={styles.field}>
            <span>{t("비밀번호")}</span>
            <input type="password" name="password" minLength={4} maxLength={100} autoComplete="new-password" aria-describedby="inquiry-password-help" required placeholder={t("임시 비밀번호를 입력하세요")} />
            <small id="inquiry-password-help" className={styles.fieldHint}>{t("4자 이상으로 입력해 주세요. 작성한 글을 찾을 때 사용합니다.")}</small>
          </label>
          <label className={`${styles.field} ${styles.fieldWide}`}>
            <span>{t("의뢰 내용")}</span>
            <textarea name="content" required rows={6} placeholder={t("차량명, 노선, 도색 등 제작에 필요한 정보를 적어 주세요.")} />
          </label>
          <div className={`${styles.field} ${styles.fieldWide}`} role="group" aria-labelledby="inquiry-attachments-label">
            <span id="inquiry-attachments-label">{t("첨부 파일")}</span>
            <div className={styles.attachmentPicker}>
              <input ref={fileInputRef} type="file" name="files" multiple onChange={handleFileChange} className={styles.hiddenInput} />
              <button type="button" className={styles.fileButton} onClick={() => fileInputRef.current?.click()}>
                <Paperclip aria-hidden="true" size={17} /> {t("파일 선택")}
              </button>
              <small className={styles.fieldHint}>{t("참고 사진이나 자료가 있으면 첨부해 주세요. (선택)")}</small>
            </div>
            {previewFiles.length > 0 && (
              <ul className={styles.previewList}>
                {previewFiles.map((file) => (
                  <li key={file.id} className={styles.previewItem}>
                    {file.url ? (
                      <button type="button" className={styles.previewButton} onClick={() => setSelectedPreview(file)} title={t("{name} 크게 보기", { name: file.name })}>
                        <img src={file.url} alt={file.name} />
                      </button>
                    ) : <span className={styles.fileName}>{file.name}</span>}
                    <button type="button" className={styles.removeButton} onClick={() => handleRemoveFile(file.id)} aria-label={t("{name} 삭제", { name: file.name })} title={t("삭제")}>
                      <X aria-hidden="true" size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}
        <div className={styles.submitActions}>
          {isPagesPreview && <small className={styles.fieldHint}>{t("신청 결과는 공식 접수 서버 화면에서 확인할 수 있습니다.")}</small>}
          <button type="submit" disabled={isSubmitting}>{isSubmitting ? t("신청 중...") : t("신청하기")}</button>
        </div>
      </form>

      {selectedPreview?.url && (
        <div role="dialog" aria-modal="true" aria-label={t("{name} 미리보기", { name: selectedPreview.name })} className={styles.modal} onClick={() => setSelectedPreview(null)}>
          <div className={styles.modalBody} onClick={(event) => event.stopPropagation()}>
            <img src={selectedPreview.url} alt={selectedPreview.name} />
            <button type="button" onClick={() => setSelectedPreview(null)} aria-label={t("미리보기 닫기")} title={t("닫기")}><X aria-hidden="true" /></button>
          </div>
        </div>
      )}
    </section>
  );
}
