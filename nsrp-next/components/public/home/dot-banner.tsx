"use client";

import { useI18n } from "@/lib/i18n/client";

import { useMemo } from "react";
import type { PublicTrainBannerItem, PublicTrainBannerSector } from "@/types/train-banner";

// Custom 1600x200 backgrounds put the lower wire on row 131 and the rail top on row 189.
// The 57px sprite therefore sits 11px above the bottom: pantograph on the wire, wheels on the rail.
const TRAIN_HEIGHT = 57;
const TRAIN_BOTTOM = 11;
const TRAIN_BAND_TOP = 200 - TRAIN_BOTTOM - TRAIN_HEIGHT;
const SURFACE_RAIL_HEIGHT = 30;
const TUNNEL_RAIL_HEIGHT = 70;
// The raised rail begins 12 pixels down in the bundled track artwork.
const BUNDLED_RAIL_TOP = 12;

interface DotBannerProps {
  sectors: PublicTrainBannerSector[];
}

function orderedItems(items: PublicTrainBannerItem[], runOrder: PublicTrainBannerSector["runOrder"]) {
  const visibleItems = items.filter((item) => item.imageUrl);
  if (runOrder === "seq") return visibleItems;
  return [...visibleItems].sort((a, b) => ((a.itemId * 9301 + 49297) % 233280) - ((b.itemId * 9301 + 49297) % 233280));
}

function resolveDirection(direction: PublicTrainBannerSector["direction"], itemId: number): "left" | "right" {
  if (direction === "left" || direction === "right") return direction;
  return (itemId * 9301 + 49297) % 2 === 0 ? "left" : "right";
}

export function DotBanner({ sectors }: DotBannerProps) {
  const { t } = useI18n();
  const orderedSectors = useMemo(
    () => [...sectors].sort((a, b) => a.sortOrder - b.sortOrder),
    [sectors]
  );

  return (
    <section className="bg_train">
      <h2 className="sr-only">{t("철도도트 구동")}</h2>
      {orderedSectors.map((sector) => {
        const items = orderedItems(sector.items, sector.runOrder);
        const travelDuration = Math.max(3, Math.round(1600 / Math.max(sector.speed, 1)));
        const interval = Math.max(sector.intervalSec, 0);
        const isSurface = sector.sectorKey === "bridge" || sector.sectorKey === "ground";
        const backgroundUrl = sector.backgroundUrl || (isSurface ? "/images/bg.png" : "/images/bg_2.png");
        const isBundledSurface = backgroundUrl === "/images/bg.png";
        const isBundledTunnel = backgroundUrl === "/images/bg_2.png";
        if (sector.sectorKey === "bridge" && isBundledSurface && items.length === 0) return null;
        const usesBundledRail = isBundledSurface || isBundledTunnel;
        const railHeight = isBundledSurface ? SURFACE_RAIL_HEIGHT : TUNNEL_RAIL_HEIGHT;
        const wheelOffset = usesBundledRail ? railHeight - BUNDLED_RAIL_TOP : TRAIN_BOTTOM;
        const backgroundStyle: React.CSSProperties = usesBundledRail
          ? { height: isBundledSurface ? "110px" : `${railHeight + (items.length ? TRAIN_HEIGHT - BUNDLED_RAIL_TOP : 0)}px` }
          : {
              height: "200px",
              backgroundImage: `url(${backgroundUrl})`,
              backgroundSize: "1600px 200px",
              backgroundPosition: "left top",
              backgroundRepeat: "repeat-x",
            };

        return (
          <div
            key={sector.sectorKey}
            className="bg-train__track"
            data-scene={isBundledSurface ? "sky" : isBundledTunnel ? "tunnel" : undefined}
            style={backgroundStyle}
          >
            <span className="sr-only">{sector.sectorName}</span>
            {usesBundledRail && (
              <div aria-hidden="true" className="bg-train__rail" style={{ height: `${railHeight}px` }} />
            )}
            {items.map((item, index) => {
              const trainDirection = resolveDirection(sector.direction, item.itemId);
              return (
                <img
                  key={item.itemId}
                  className="bg-train__train"
                  src={item.imageUrl ?? ""}
                  alt=""
                  style={{
                    animationName: trainDirection === "left" ? "train_move_2" : "train_move",
                    animationDuration: `${travelDuration}s`,
                    animationDelay: `${index * interval}s`,
                    width: "auto",
                    height: `${TRAIN_HEIGHT}px`,
                    bottom: `${wheelOffset}px`,
                  }}
                />
              );
            })}
            {!usesBundledRail && (
              // Redraw only the train band of the background on top, so poles pass in front of the train.
              <div
                aria-hidden="true"
                className="bg-train__foreground"
                style={{
                  backgroundImage: `url(${backgroundUrl})`,
                  backgroundSize: "1600px 200px",
                  backgroundPosition: `left -${TRAIN_BAND_TOP}px`,
                  backgroundRepeat: "repeat-x",
                  height: `${TRAIN_HEIGHT}px`,
                  bottom: `${TRAIN_BOTTOM}px`,
                }}
              />
            )}
          </div>
        );
      })}
    </section>
  );
}
