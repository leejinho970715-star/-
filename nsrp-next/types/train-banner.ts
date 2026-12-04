export type TrainBannerSectorKey = "bridge" | "ground" | "underground1" | "underground2";
export type TrainBannerDirection = "left" | "right" | "random";
export type TrainBannerRunOrder = "seq" | "random";

export interface PublicTrainBannerItem {
  itemId: number;
  imageUrl: string | null;
  sortOrder: number;
}

export interface PublicTrainBannerSector {
  sectorKey: TrainBannerSectorKey;
  sectorName: string;
  sortOrder: number;
  direction: TrainBannerDirection;
  runOrder: TrainBannerRunOrder;
  speed: number;
  intervalSec: number;
  backgroundUrl: string | null;
  items: PublicTrainBannerItem[];
}
