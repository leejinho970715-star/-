"use client";

import { useI18n } from "@/lib/i18n/client";
const BLUE = "#0b57b8";

export function PagePreparing() {
  const { t } = useI18n();
  return (
    <section
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "28px",
        minHeight: "60vh",
        padding: "80px 20px",
        textAlign: "center",
      }}
    >
      <h2 className="sr-only">{t("페이지 준비중")}</h2>

      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-hidden="true"
        style={{ width: "clamp(96px, 22vw, 150px)", height: "auto" }}
      >
        <circle cx="60" cy="60" r="52" fill="none" stroke={BLUE} strokeWidth="10" />
        <rect x="52" y="28" width="16" height="38" rx="2" fill={BLUE} />
        <rect x="52" y="74" width="16" height="16" rx="2" fill={BLUE} />
      </svg>

      <div>
        <p
          style={{
            fontSize: "clamp(20px, 3.5vw, 28px)",
            fontWeight: 700,
            marginBottom: "14px",
          }}
        >
          {t("페이지 준비중입니다.")}
        </p>
        <p
          style={{
            fontSize: "clamp(13px, 2vw, 15px)",
            lineHeight: 1.7,
            opacity: 0.75,
            wordBreak: "keep-all",
          }}
        >
          {t("현재 페이지를 준비하고 있으니 조금만 기다려주세요")}
          <br />
          {t("감사합니다.")}
        </p>
      </div>
    </section>
  );
}
