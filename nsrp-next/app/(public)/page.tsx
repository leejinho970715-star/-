import { HeroSlider } from "@/components/public/home/hero-slider";
import { NoticeSection } from "@/components/public/home/notice-section";
import { DotBanner } from "@/components/public/home/dot-banner";
import { HomeIntroduction, HomeShortcuts } from "@/components/public/home/home-navigation";
import { fetchHeroSlideSpeed, fetchHeroSlides } from "@/lib/data/hero-slides";
import { fetchTrainBanner } from "@/lib/data/train-banner";
import { isPagesPreview, siteAsset } from "@/lib/pages-preview";
import type { PublicTrainBannerSector } from "@/types/train-banner";

export const revalidate = 300;

export default async function HomePage() {
  const previewTracks: PublicTrainBannerSector[] = (["ground", "underground1", "underground2"] as const).map((sectorKey, index) => ({
    sectorKey, sectorName: sectorKey, sortOrder: index + 1, direction: "right", runOrder: "seq",
    speed: 100, intervalSec: 5, backgroundUrl: null,
    items: index === 0 ? [{ itemId: 1, sectorKey, imageUrl: siteAsset("/images/train.gif"), sortOrder: 1 }] : [],
  }));
  const [slides, slideSpeed, trainBannerSectors] = isPagesPreview
    ? [[1, 2, 3].map((id) => ({ id, imageUrl: siteAsset(`/images/slides${id}.png`) })), 6500, previewTracks] as const
    : await Promise.all([fetchHeroSlides(), fetchHeroSlideSpeed(), fetchTrainBanner()]);

  return (
    <div className="rail-home">
      <section className="rail-hero">
        <HomeIntroduction />
        <div className="rail-hero__gallery">
          {slides.some((slide) => slide.imageUrl)
            ? <HeroSlider slides={slides} slideSpeed={slideSpeed} />
            : <div className="rail-hero__fallback" aria-hidden="true" />}
        </div>
      </section>
      <HomeShortcuts />
      <DotBanner sectors={trainBannerSectors} />
      <NoticeSection />
    </div>
  );
}
