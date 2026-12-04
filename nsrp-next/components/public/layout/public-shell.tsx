"use client";

import { useEffect } from "react";
import { Header } from "@/components/public/layout/header";
import { Footer } from "@/components/public/layout/footer";
import { ImageContextMenuGuard } from "@/components/public/common/image-context-menu-guard";
import { DevToolsGuard } from "@/components/public/common/devtools-guard";
import Script from "next/script";
import "@/public/css/reset.css";
import "@/public/css/style.css";
import "@/public/css/responsive.css";
import "@/public/css/fixes.css";
import "@/public/css/darkmode.css";
import "@/public/css/rail-layout.css";

// AOS type declaration
declare global {
  interface Window {
    AOS?: {
      init: (options?: { disable?: () => boolean }) => void;
    };
  }
}

export default function PublicShell({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    // AOS initialization
    if (typeof window !== "undefined" && window.AOS) {
      window.AOS.init({
        disable: function () {
          const maxWidth = 768;
          return window.innerWidth < maxWidth;
        },
      });
    }
  }, []);

  return (
    <>
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.8.2/css/all.min.css"
      />
      <link
        href="https://unpkg.com/aos@2.3.1/dist/aos.css"
        rel="stylesheet"
      />

      <div id="wrap">
        <ImageContextMenuGuard />
        <DevToolsGuard />
        <Header />
        {children}
        <Footer />
      </div>

      <Script
        src="https://unpkg.com/aos@2.3.1/dist/aos.js"
        strategy="afterInteractive"
        onLoad={() => {
          if (window.AOS) {
            window.AOS.init({
              disable: function () {
                const maxWidth = 768;
                return window.innerWidth < maxWidth;
              },
            });
          }
        }}
      />
    </>
  );
}
