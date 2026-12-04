"use client";

import { useI18n } from "@/lib/i18n/client";

import { useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay, EffectFade } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import type { HeroSlideData } from "@/lib/data/hero-slides";
import styles from "./hero-slider.module.css";

// Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/effect-fade";

interface HeroSliderProps {
  slides?: HeroSlideData[];
  slideSpeed?: number;
}

export function HeroSlider({ slides, slideSpeed = 3000 }: HeroSliderProps) {
  const { t } = useI18n();
  const swiperRef = useRef<SwiperType | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const visibleSlides = (slides ?? []).filter(
    (slide): slide is HeroSlideData & { imageUrl: string } => Boolean(slide.imageUrl)
  );

  if (visibleSlides.length === 0) {
    return null;
  }

  const canAutoPlay = visibleSlides.length > 1;

  return (
    <div className="rail-hero-slider">
      <main className="main_visual">
        <h2 className="sr-only">{t("섹션 제목")}</h2>
        <div className="section-slides">
          <Swiper
            modules={[Navigation, Autoplay, EffectFade]}
            spaceBetween={0}
            slidesPerView={1}
            speed={1000}
            effect="fade"
            fadeEffect={{
              crossFade: true,
            }}
            autoplay={
              canAutoPlay
                ? {
                    delay: slideSpeed,
                    disableOnInteraction: false,
                  }
                : false
            }
            loop={canAutoPlay}
            navigation={{
              prevEl: ".main_visual .slides-navigation .prev button",
              nextEl: ".main_visual .slides-navigation .next button",
            }}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
            className="slides-container swiper-hero"
          >
            {visibleSlides.map((slide) => (
              <SwiperSlide key={slide.id}>
                <p className="slide-item slide-db">
                  <img
                    src={slide.imageUrl}
                    alt={t("슬라이드 {id}", { id: slide.id })}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </p>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {canAutoPlay && <div className="slides-navigation">
          <p className="prev">
            <button type="button" aria-label={t("이전 슬라이드")}>‹</button>
          </p>
          <p className="next">
            <button type="button" aria-label={t("다음 슬라이드")}>›</button>
          </p>
        </div>}
      </main>
      <div className={styles.pagination}>
        {visibleSlides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            aria-label={t("슬라이드 {id}", { id: index + 1 })}
            aria-current={index === activeIndex ? "true" : undefined}
            onClick={() => swiperRef.current?.slideToLoop(index)}
          />
        ))}
      </div>
    </div>
  );
}
