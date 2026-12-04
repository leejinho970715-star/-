"use client";

import { useI18n } from "@/lib/i18n/client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DotDetailData } from "@/types/railway";

type ManageItem = DotDetailData["manageList"][number];
type DetailItem = DotDetailData["detailList"][number];
type CompositionItem = DetailItem["compositions"][number];
type TrainRowItem = CompositionItem["rowList"][number];

const FALLBACK_TRAIN_IMAGE_CELL_WIDTH = 208;
const TRAIN_DOT_TABLE_HEIGHT = 57;
const TRACK_HEIGHT = 3;
const DIVIDER_WIDTH = 1;
const TRACK_COLOR = "#6E391A";
const TRAIN_BACKGROUND_COLOR = "#00c6ff";
const TABLE_CELL_BACKGROUND_COLOR = "#e4e2e2";
const TABLE_FONT_SIZE = "12px";
const LABEL_CELL_WIDTH = 84;
const LABEL_TEXT_PADDING = 4;
const REMARKS_COLUMN_WIDTH = 120;
const CELL_HEIGHT = 18;

// The sky and the track are painted on a box inside the cell, not on the cell itself: collapsed table
// borders put cell edges on half pixels, so a cell background blurs into the borders at 100%/125%/150%
// display scaling (a mixed line under the top border and above the track). The inner box sits on whole pixels.
// The track stays inside the box so layers with and without a remark keep the same row height.
const TRAIN_ROW_HEIGHT = TRAIN_DOT_TABLE_HEIGHT + TRACK_HEIGHT;
const trainBackdropStyle: React.CSSProperties = {
  boxSizing: "border-box",
  height: `${TRAIN_ROW_HEIGHT}px`,
  paddingBottom: TRACK_HEIGHT,
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "center",
  backgroundColor: TRAIN_BACKGROUND_COLOR,
  backgroundImage: `linear-gradient(to top, ${TRACK_COLOR} ${TRACK_HEIGHT}px, transparent ${TRACK_HEIGHT}px)`,
};

function TrainBackdrop({ children }: { children?: React.ReactNode }) {
  return <div data-train-backdrop="true" style={trainBackdropStyle}>{children}</div>;
}

// With cars, the 편성사진 fills the whole dot row (57 dot + 3 track = 60px). It is pinned to the cell
// edges instead of sitting in flow, because an in-flow image lands on a half pixel inside the
// collapsed borders and leaves a 1-device-pixel strip of cell background above and below it.
const COMPOSITION_IMAGE_HEIGHT_WITH_TRAIN = TRAIN_DOT_TABLE_HEIGHT + TRACK_HEIGHT;

function hasTrainRows(composition: CompositionItem) {
  return composition.rowList.some((row) => row.itemKind !== "divider");
}

function getCompositionImageHeight(composition: CompositionItem) {
  return hasTrainRows(composition) ? COMPOSITION_IMAGE_HEIGHT_WITH_TRAIN : TRAIN_DOT_TABLE_HEIGHT;
}

// Without cars, the 차호사진 cell keeps the track's height so rows line up, but no track is drawn under it.
function getCompositionCellBottomStyle(composition: CompositionItem): React.CSSProperties {
  return hasTrainRows(composition)
    ? { paddingBottom: 0, position: "relative" }
    : { paddingBottom: TRACK_HEIGHT };
}

const cellStyle: React.CSSProperties = {
  height: `${CELL_HEIGHT}px`,
  border: "1px solid #000",
  backgroundColor: TABLE_CELL_BACKGROUND_COLOR,
  color: "#000",
  lineHeight: `${CELL_HEIGHT}px`,
  verticalAlign: "middle",
  fontWeight: "bold",
  fontSize: TABLE_FONT_SIZE,
  textAlign: "center",
  padding: 0,
};

const remarksCellStyle: React.CSSProperties = {
  width: `${REMARKS_COLUMN_WIDTH}px`,
  minWidth: `${REMARKS_COLUMN_WIDTH}px`,
  maxWidth: `${REMARKS_COLUMN_WIDTH}px`,
  border: "1pt solid #000",
  backgroundColor: TABLE_CELL_BACKGROUND_COLOR,
  color: "#000",
  verticalAlign: "middle",
  lineHeight: `${CELL_HEIGHT}px`,
  fontWeight: "bold",
  fontSize: TABLE_FONT_SIZE,
  textAlign: "center",
  padding: "4px",
  whiteSpace: "pre-line",
};

interface ImageSize {
  width: number;
  height: number;
}

function getDisplayImageSize(
  naturalWidth: number,
  naturalHeight: number,
  maxHeight = TRAIN_DOT_TABLE_HEIGHT,
  maxWidth = Number.POSITIVE_INFINITY
): ImageSize {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return { width: LABEL_CELL_WIDTH, height: maxHeight };
  }

  const scale = Math.min(
    1,
    maxHeight / naturalHeight,
    maxWidth / naturalWidth
  );

  return {
    width: Math.ceil(naturalWidth * scale),
    height: Math.ceil(naturalHeight * scale),
  };
}

function useImageSize(src: string | null, height = TRAIN_DOT_TABLE_HEIGHT) {
  const [size, setSize] = useState<ImageSize | null>(null);
  useEffect(() => {
    if (!src) return;
    const image = new Image();
    image.onload = () => setSize({
      width: Math.ceil(image.naturalWidth * height / image.naturalHeight),
      height,
    });
    image.src = src;
  }, [src, height]);
  return size;
}

function getTrainRowImagePath(row: TrainRowItem) {
  return row.filePath || "/images/placeholder.png";
}

function useTrainRowImageSizes(rows: CompositionItem["rowList"]) {
  const [sizes, setSizes] = useState<ImageSize[]>([]);
  const imagePaths = rows.map(getTrainRowImagePath).join("|");

  useEffect(() => {
    let canceled = false;

    if (rows.length === 0) {
      Promise.resolve().then(() => {
        if (!canceled) {
          setSizes([]);
        }
      });
      return;
    }

    Promise.all(
      rows.map((row) =>
        new Promise<ImageSize>((resolve) => {
          if (row.itemKind === "divider") {
            resolve({ width: DIVIDER_WIDTH, height: TRAIN_DOT_TABLE_HEIGHT });
            return;
          }
          const image = new Image();
          image.onload = () => {
            resolve(getDisplayImageSize(
              image.naturalWidth,
              image.naturalHeight,
              TRAIN_DOT_TABLE_HEIGHT
            ));
          };
          image.onerror = () => {
            resolve({
              width: FALLBACK_TRAIN_IMAGE_CELL_WIDTH,
              height: TRAIN_DOT_TABLE_HEIGHT,
            });
          };
          image.src = getTrainRowImagePath(row);
        })
      )
    ).then((nextSizes) => {
      if (!canceled) {
        setSizes(nextSizes);
      }
    });

    return () => {
      canceled = true;
    };
  }, [rows, imagePaths]);

  return sizes;
}

function getTrainRowWidths(rows: CompositionItem["rowList"], sizes: ImageSize[]) {
  return rows.map((row, index) => row.itemKind === "divider"
    ? DIVIDER_WIDTH
    : sizes[index]?.width ?? FALLBACK_TRAIN_IMAGE_CELL_WIDTH
  );
}

// 오른쪽 빈공간 맞춤: every row of a 차량명칭란 ends at the widest row's right edge. Only the shortfall is
// filled, so a row made of several layers is not padded layer by layer.
export function getRowFillWidths(naturalWidths: number[], eligible: boolean[]): number[] {
  const target = Math.max(0, ...naturalWidths);
  // Text-sized label columns give fractional widths; keep hundredths so the right edges meet exactly.
  return naturalWidths.map((width, index) => (eligible[index] ? Math.max(0, Math.round((target - width) * 100) / 100) : 0));
}

function sameNumbers(a: number[], b: number[]) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

// Widths depend on loaded images, translated labels and borders, so rows are measured after layout.
// A row's natural width is its current width minus the fill it already carries.
function useRowFills(rowCount: number, enabled: boolean, eligible: boolean[]) {
  const elements = useRef<(HTMLElement | null)[]>([]);
  const [fills, setFills] = useState<number[]>([]);
  const appliedFills = useRef<number[]>([]);
  const eligibleKey = eligible.map(Number).join("");

  useLayoutEffect(() => {
    appliedFills.current = fills;
  }, [fills]);

  useEffect(() => {
    if (!enabled || typeof ResizeObserver === "undefined") return;
    const rowEligible = eligibleKey.split("").map((flag) => flag === "1");
    const measure = () => {
      const natural = Array.from({ length: rowCount }, (_, index) => {
        const element = elements.current[index];
        return element ? element.getBoundingClientRect().width - (appliedFills.current[index] ?? 0) : 0;
      });
      const next = getRowFillWidths(natural, rowEligible);
      setFills((previous) => (sameNumbers(previous, next) ? previous : next));
    };
    // ResizeObserver reports every observed row once on start, then again whenever a row changes size.
    const observer = new ResizeObserver(measure);
    elements.current.slice(0, rowCount).forEach((element) => element && observer.observe(element));
    return () => observer.disconnect();
  }, [rowCount, enabled, eligibleKey]);

  const rowRef = useCallback((index: number) => (element: HTMLElement | null) => {
    elements.current[index] = element;
  }, []);

  return { fills: enabled ? fills : [], rowRef };
}

function SpacerTrainCell({ width }: { width: number }) {
  if (width <= 0) {
    return null;
  }

  return (
    <td
      style={{
        width: `${width}px`,
        minWidth: `${width}px`,
        maxWidth: `${width}px`,
        height: `${TRAIN_ROW_HEIGHT}px`,
        border: "none",
        borderRight: "1px solid #000",
        padding: 0,
      }}
    >
      <TrainBackdrop />
    </td>
  );
}

function SpacerInfoCell({ width }: { width: number }) {
  if (width <= 0) {
    return null;
  }

  return (
    <td
      style={{
        ...cellStyle,
        width: `${width}px`,
        minWidth: `${width}px`,
        maxWidth: `${width}px`,
        padding: 0,
        lineHeight: `${CELL_HEIGHT}px`,
        // Filler only widens the train row; its info cells stay invisible (no border, no background).
        border: "none",
        backgroundColor: "transparent",
      }}
    />
  );
}

// null leaves the column to its content: without a 차호사진 the 차량제원 labels set the width.
function getCompositionCellStyle(
  width: number | null,
  style?: React.CSSProperties
): React.CSSProperties {
  return {
    ...(width === null ? {} : { width: `${width}px`, minWidth: `${width}px`, maxWidth: `${width}px` }),
    ...style,
  };
}

function getManageSectionTitle(manage: DetailItem) {
  return manage.sectionTitle ?? "";
}

function DividerCell({ rowSpan = 1, besideRemark = false }: { rowSpan?: number; besideRemark?: boolean }) {
  // A trailing divider shares the remark cell's border.
  const width = besideRemark ? 0 : DIVIDER_WIDTH;
  return (
    <td
      data-train-divider="true"
      rowSpan={rowSpan}
      style={{
        width,
        minWidth: width,
        padding: 0,
        // Suppress adjacent collapsed cell borders so they do not widen the divider.
        borderLeft: "hidden",
        borderRight: besideRemark ? undefined : "hidden",
        backgroundColor: besideRemark ? undefined : "#000",
      }}
    />
  );
}

function CompositionImage({
  composition,
  size,
}: {
  composition: CompositionItem;
  size: ImageSize | null;
}) {
  if (!composition.compositionImagePath) {
    return null;
  }
  const fillsCell = hasTrainRows(composition);
  const height = getCompositionImageHeight(composition);

  return (
    <img
      src={composition.compositionImagePath}
      alt={composition.compositionNo}
      style={{
        display: "block",
        // Filling the cell: the collapsed borders take 0.5px from each side, so the inside is
        // narrower than the image's natural width; "contain" would shrink it and reopen the strips.
        ...(fillsCell
          ? { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill" }
          : {
            width: size ? `${size.width}px` : "auto",
            height: `${height}px`,
            maxHeight: `${height}px`,
            objectFit: "contain",
          }),
        imageRendering: "pixelated",
      }}
    />
  );
}

function getTrainImageCellStyle(
  index: number,
  rowCount: number,
  width: number,
  hasTrailingSpacer: boolean,
): React.CSSProperties {
  return {
    // Keep collapsed borders from shrinking the image and leaving a subpixel gap above the track.
    boxSizing: "content-box",
    width: `${width}px`,
    minWidth: `${width}px`,
    maxWidth: `${width}px`,
    height: `${TRAIN_ROW_HEIGHT}px`,
    border: "none",
    // Always set both sides: the fill can appear after the first render, and React warns when a
    // longhand next to the border shorthand disappears on rerender.
    borderLeft: index === 0 ? "1px solid #000" : "none",
    borderRight: index === rowCount - 1 && !hasTrailingSpacer ? "1px solid #000" : "none",
    textAlign: "center",
    verticalAlign: "bottom",
    padding: 0,
    overflow: "hidden",
  };
}

function TrainRowImage({
  row,
  size,
}: {
  row: TrainRowItem;
  size: ImageSize | null;
}) {
  return (
    <img
      src={getTrainRowImagePath(row)}
      alt={row.trainRowNo}
      style={{
        display: "block",
        width: size ? `${size.width}px` : "100%",
        height: size ? `${size.height}px` : "auto",
        maxHeight: `${TRAIN_DOT_TABLE_HEIGHT}px`,
        objectFit: "contain",
        imageRendering: "pixelated",
        margin: 0,
      }}
    />
  );
}

type TrainDisplayProps = {
  composition: CompositionItem;
  showRemarksColumn: boolean;
  // Blank train cells added after the last car so the row reaches the section's right edge.
  fillWidth: number;
  remarksText: string | null;
  sectionTitle?: string;
  attachToPrevious?: boolean;
  measureRef?: (element: HTMLDivElement | null) => void;
};

// A table without the title row draws its own top line; a table stacked under another overlaps
// that table's bottom line by 1px so the two read as one table.
function getTrainTableWrapperStyle(hasTitle: boolean, attachToPrevious = false): React.CSSProperties {
  return {
    width: "max-content",
    lineHeight: 0,
    marginBottom: 0,
    marginTop: attachToPrevious ? -1 : 0,
    borderTop: hasTitle ? undefined : "1px solid #000",
  };
}

function TrainRemarksHeading({ title, trainColumns, showRemark }: { title: string; trainColumns: number; showRemark: boolean }) {
  const { t } = useI18n();
  return (
    <tr>
      <td colSpan={trainColumns} style={{ ...cellStyle, textAlign: "left", paddingLeft: "10px", overflowWrap: "anywhere" }}>
        {title}
      </td>
      {showRemark && (
        <td style={{ ...remarksCellStyle, height: `${CELL_HEIGHT}px`, padding: 0 }}>
          {t("비고")}
        </td>
      )}
    </tr>
  );
}

// 261130 #7: flag image before the country name, sized to the text row.
function CountryWithFlag({ flagPath, name }: { flagPath: string; name: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 2, verticalAlign: "top", height: `${CELL_HEIGHT}px` }}>
      <img src={flagPath} alt="" aria-hidden="true" style={{ height: 10, width: "auto", display: "block" }} />
      {name}
    </span>
  );
}

function TrainDisplayFull({
  composition,
  showRemarksColumn,
  fillWidth,
  remarksText,
  sectionTitle,
  attachToPrevious,
  measureRef,
}: TrainDisplayProps) {
  const compositionImageSize = useImageSize(composition.compositionImagePath, getCompositionImageHeight(composition));
  const rowImageSizes = useTrainRowImageSizes(composition.rowList);
  const rowWidths = getTrainRowWidths(composition.rowList, rowImageSizes);
  const spacerWidth = fillWidth;
  const hasTrailingSpacer = spacerWidth > 0;
  const compositionCellWidth = composition.compositionImagePath
    ? (compositionImageSize?.width ?? LABEL_CELL_WIDTH)
    : null;
  const { t } = useI18n();
  const rows: { label: string; key: keyof CompositionItem["rowList"][number] }[] = [
    { label: "차량번호", key: "trainRowNo" },
    { label: "차량종류", key: "trainRowType" },
    { label: "제어방식", key: "trainRowControl" },
    { label: "제작년도", key: "trainRowYear" },
    { label: "제작국가", key: "trainRowCountry" },
    { label: "제작사",   key: "trainRowCompany" },
    { label: "비고",     key: "etc" },
  ];

  return (
    <div ref={measureRef} style={getTrainTableWrapperStyle(sectionTitle !== undefined, attachToPrevious)}>
      <table style={{ borderCollapse: "collapse", borderSpacing: 0, border: "none", marginTop: 0, marginBottom: 0, tableLayout: "fixed" }}>
        <tbody>
          {sectionTitle !== undefined && (
            <TrainRemarksHeading title={sectionTitle} trainColumns={1 + rowWidths.length + Number(hasTrailingSpacer)} showRemark={showRemarksColumn} />
          )}
          <tr>
            <td
              style={getCompositionCellStyle(compositionCellWidth, {
                borderTop: "none",
                borderLeft: "1px solid #000",
                borderRight: "1px solid #000",
                borderBottom: "none",
                backgroundColor: TABLE_CELL_BACKGROUND_COLOR,
                color: "#fff",
                height: `${TRAIN_DOT_TABLE_HEIGHT}px`,
                padding: 0,
                verticalAlign: "top",
                fontWeight: "bold",
                fontSize: TABLE_FONT_SIZE,
                textAlign: "center",
                ...getCompositionCellBottomStyle(composition),
              })}
            >
              <CompositionImage composition={composition} size={compositionImageSize} />
            </td>
            {composition.rowList.map((row, idx) => row.itemKind === "divider" ? (
              <DividerCell key={idx} rowSpan={rows.length + 1} besideRemark={showRemarksColumn && idx === rowWidths.length - 1} />
            ) : (
              <td
                key={idx}
                style={getTrainImageCellStyle(
                  idx,
                  composition.rowList.length,
                  rowWidths[idx],
                  hasTrailingSpacer
                )}
              >
                <TrainBackdrop>
                  <TrainRowImage row={row} size={rowImageSizes[idx] ?? null} />
                </TrainBackdrop>
              </td>
            ))}
            <SpacerTrainCell width={spacerWidth} />
            {showRemarksColumn && (
              <td
                rowSpan={rows.length + 1}
                style={{
                  ...remarksCellStyle,
                  borderTop: "none",
                }}
              >
                {remarksText ? t(remarksText) : remarksText}
              </td>
            )}
          </tr>
          {rows.map(({ label, key }) => {
            const colorKeyMap: Record<string, { bg: keyof CompositionItem["rowList"][number]; text: keyof CompositionItem["rowList"][number] }> = {
              trainRowNo: { bg: "noBgColor", text: "noTextColor" },
              trainRowType: { bg: "typeBgColor", text: "typeTextColor" },
              trainRowControl: { bg: "controlBgColor", text: "controlTextColor" },
              trainRowYear: { bg: "yearBgColor", text: "yearTextColor" },
            };
            const colorKeys = colorKeyMap[key];
            return (
              <tr key={label}>
                <td
                  style={{
                    ...getCompositionCellStyle(compositionCellWidth, cellStyle),
                    ...(compositionCellWidth === null ? { whiteSpace: "nowrap", padding: `0 ${LABEL_TEXT_PADDING}px` } : { padding: 0 }),
                  }}
                >
                  {t(label)}
                </td>
                {composition.rowList.map((row, idx) => row.itemKind === "divider" ? null : (
                  <td key={idx} style={{
                    ...cellStyle,
                    width: `${rowWidths[idx]}px`,
                    minWidth: `${rowWidths[idx]}px`,
                    maxWidth: `${rowWidths[idx]}px`,
                    padding: 0,
                    lineHeight: `${CELL_HEIGHT}px`,
                    backgroundColor: (colorKeys ? (row[colorKeys.bg] as string | null) : null) || TABLE_CELL_BACKGROUND_COLOR,
                    color: (colorKeys ? (row[colorKeys.text] as string | null) : null) || "#000",
                  }}>
                    {key === "trainRowCountry" && row.countryFlagPath ? (
                      <CountryWithFlag flagPath={row.countryFlagPath} name={t(row.trainRowCountry ?? "-")} />
                    ) : t((row[key] as string | null) ?? "-")}
                  </td>
                ))}
                <SpacerInfoCell width={spacerWidth} />
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TrainDisplayImageOnly({
  composition,
  fillWidth,
  showRemarksColumn,
  remarksText,
  sectionTitle,
  attachToPrevious,
  measureRef,
}: TrainDisplayProps) {
  const compositionImageSize = useImageSize(composition.compositionImagePath, getCompositionImageHeight(composition));
  const rowImageSizes = useTrainRowImageSizes(composition.rowList);
  const rowWidths = getTrainRowWidths(composition.rowList, rowImageSizes);
  const spacerWidth = fillWidth;
  const hasTrailingSpacer = spacerWidth > 0;
  const hasCompositionImage = !!composition.compositionImagePath;
  const trainColumns = Number(hasCompositionImage) + rowWidths.length + Number(hasTrailingSpacer);
  const compositionCellWidth = hasCompositionImage
    ? (compositionImageSize?.width ?? LABEL_CELL_WIDTH)
    : 0;

  return (
    <div ref={measureRef} style={getTrainTableWrapperStyle(sectionTitle !== undefined, attachToPrevious)}>
      <table style={{ borderCollapse: "collapse", borderSpacing: 0, border: "none", marginTop: 0, marginBottom: 0, tableLayout: "fixed" }}>
        <tbody>
          {sectionTitle !== undefined && (
            <TrainRemarksHeading title={sectionTitle} trainColumns={Math.max(1, trainColumns)} showRemark={showRemarksColumn} />
          )}
          <tr>
            {sectionTitle !== undefined && trainColumns === 0 && <td style={cellStyle} />}
            {hasCompositionImage && (
              <td
                style={getCompositionCellStyle(compositionCellWidth, {
                  borderTop: "none",
                  borderLeft: "1px solid #000",
                  borderRight: "1px solid #000",
                  borderBottom: "none",
                  backgroundColor: TABLE_CELL_BACKGROUND_COLOR,
                  color: "#fff",
                  height: `${TRAIN_DOT_TABLE_HEIGHT}px`,
                  padding: 0,
                  verticalAlign: "top",
                  fontWeight: "bold",
                  fontSize: TABLE_FONT_SIZE,
                  textAlign: "center",
                  ...getCompositionCellBottomStyle(composition),
                })}
              >
                <CompositionImage composition={composition} size={compositionImageSize} />
              </td>
            )}
            {composition.rowList.map((row, idx) => row.itemKind === "divider" ? (
              <DividerCell key={idx} besideRemark={showRemarksColumn && idx === rowWidths.length - 1} />
            ) : (
              <td
                key={idx}
                style={getTrainImageCellStyle(
                  idx,
                  composition.rowList.length,
                  rowWidths[idx],
                  hasTrailingSpacer
                )}
              >
                <TrainBackdrop>
                  <TrainRowImage row={row} size={rowImageSizes[idx] ?? null} />
                </TrainBackdrop>
              </td>
            ))}
            <SpacerTrainCell width={spacerWidth} />
            {showRemarksColumn && (
              <td
                style={{
                  ...remarksCellStyle,
                  borderTop: "none",
                }}
              >
                {remarksText}
              </td>
            )}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function TrainDisplayImageWithNumber({
  composition,
  fillWidth,
  showRemarksColumn,
  remarksText,
  sectionTitle,
  attachToPrevious,
  measureRef,
}: TrainDisplayProps) {
  const compositionImageSize = useImageSize(composition.compositionImagePath, getCompositionImageHeight(composition));
  const rowImageSizes = useTrainRowImageSizes(composition.rowList);
  const rowWidths = getTrainRowWidths(composition.rowList, rowImageSizes);
  const spacerWidth = fillWidth;
  const hasTrailingSpacer = spacerWidth > 0;
  const hasCompositionImage = !!composition.compositionImagePath;
  const trainColumns = Number(hasCompositionImage) + rowWidths.length + Number(hasTrailingSpacer);
  const compositionCellWidth = hasCompositionImage
    ? (compositionImageSize?.width ?? LABEL_CELL_WIDTH)
    : 0;

  return (
    <div ref={measureRef} style={getTrainTableWrapperStyle(sectionTitle !== undefined, attachToPrevious)}>
      <table style={{ borderCollapse: "collapse", borderSpacing: 0, border: "none", marginTop: 0, marginBottom: 0, tableLayout: "fixed" }}>
        <tbody>
          {sectionTitle !== undefined && (
            <TrainRemarksHeading title={sectionTitle} trainColumns={Math.max(1, trainColumns)} showRemark={showRemarksColumn} />
          )}
          <tr>
            {sectionTitle !== undefined && trainColumns === 0 && <td rowSpan={2} style={cellStyle} />}
            {hasCompositionImage && (
              <td
                style={getCompositionCellStyle(compositionCellWidth, {
                  borderTop: "none",
                  borderLeft: "1px solid #000",
                  borderRight: "1px solid #000",
                  borderBottom: "none",
                  backgroundColor: TABLE_CELL_BACKGROUND_COLOR,
                  color: "#fff",
                  height: `${TRAIN_DOT_TABLE_HEIGHT}px`,
                  padding: 0,
                  verticalAlign: "top",
                  fontWeight: "bold",
                  fontSize: TABLE_FONT_SIZE,
                  textAlign: "center",
                  ...getCompositionCellBottomStyle(composition),
                })}
                rowSpan={2}
              >
                <CompositionImage composition={composition} size={compositionImageSize} />
              </td>
            )}
            {composition.rowList.map((row, idx) => row.itemKind === "divider" ? (
              <DividerCell key={idx} rowSpan={2} besideRemark={showRemarksColumn && idx === rowWidths.length - 1} />
            ) : (
              <td
                key={idx}
                style={getTrainImageCellStyle(
                  idx,
                  composition.rowList.length,
                  rowWidths[idx],
                  hasTrailingSpacer
                )}
              >
                <TrainBackdrop>
                  <TrainRowImage row={row} size={rowImageSizes[idx] ?? null} />
                </TrainBackdrop>
              </td>
            ))}
            <SpacerTrainCell width={spacerWidth} />
            {showRemarksColumn && (
              <td
                rowSpan={2}
                style={{
                  ...remarksCellStyle,
                  borderTop: "none",
                }}
              >
                {remarksText}
              </td>
            )}
          </tr>
          <tr>
            {composition.rowList.map((row, idx) => row.itemKind === "divider" ? null : (
              <td key={idx} style={{
                ...cellStyle,
                width: `${rowWidths[idx]}px`,
                minWidth: `${rowWidths[idx]}px`,
                maxWidth: `${rowWidths[idx]}px`,
                backgroundColor: row.noBgColor || TABLE_CELL_BACKGROUND_COLOR,
                color: row.noTextColor || "#000",
              }}>
                {row.trainRowNo}
              </td>
            ))}
            <SpacerInfoCell width={spacerWidth} />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function TrainDisplay(props: TrainDisplayProps) {
  switch (props.composition.displayType) {
    case "image_only":
      return <TrainDisplayImageOnly {...props} />;
    case "image_with_number":
      return <TrainDisplayImageWithNumber {...props} />;
    case "full":
    default:
      return <TrainDisplayFull {...props} />;
  }
}

function ManageDetailSection({
  manage,
  fillWidths,
  showTitle = true,
  attachFirst = false,
}: {
  manage: DetailItem;
  // Given by a parent that aligns whole rows of layers; otherwise this section aligns its own compositions.
  fillWidths?: number[];
  // Only the first row of a 차량명칭란 carries the title.
  showTitle?: boolean;
  attachFirst?: boolean;
}) {
  const { t } = useI18n();
  const first = manage.compositions[0];
  const sectionRemark = manage.sectionRemarkEnabled
    ? (manage.sectionRemark ?? "").trim()
    : "";
  const hasRemarksColumn = sectionRemark.length > 0;
  const ownRows = useRowFills(
    manage.compositions.length,
    !fillWidths && manage.sectionWidthAlign && !hasRemarksColumn,
    manage.compositions.map(() => true)
  );
  const rowFills = fillWidths ?? ownRows.fills;
  const firstFullCompositionIndex = manage.compositions.findIndex(
    (composition) => composition.displayType === "full"
  );
  const remarkOwnerIndex = firstFullCompositionIndex >= 0 ? firstFullCompositionIndex : 0;
  const sectionTitle = getManageSectionTitle(manage);
  const titleCellStyle: React.CSSProperties = {
    ...cellStyle,
    width: `${FALLBACK_TRAIN_IMAGE_CELL_WIDTH}px`,
    minWidth: `${FALLBACK_TRAIN_IMAGE_CELL_WIDTH}px`,
    maxWidth: `${FALLBACK_TRAIN_IMAGE_CELL_WIDTH}px`,
    textAlign: "left",
    paddingLeft: "10px",
    fontWeight: "bold",
  };

  return (
    <div>
      {/* The title row lives inside the first train table; render it alone only when there is no train. */}
      {!first && (
        <table style={{ borderCollapse: "collapse", borderSpacing: 0, border: "none", marginBottom: 0 }}>
          <tbody>
            <tr><td style={titleCellStyle}>{sectionTitle}</td></tr>
          </tbody>
        </table>
      )}
      {manage.compositions.map((composition, idx) => (
        <TrainDisplay
          key={`${manage.trainManageId}-${composition.compositionNo}-${idx}`}
          composition={composition}
          showRemarksColumn={hasRemarksColumn}
          fillWidth={rowFills[idx] ?? 0}
          measureRef={fillWidths ? undefined : ownRows.rowRef(idx)}
          remarksText={idx === remarkOwnerIndex ? t(sectionRemark) : null}
          sectionTitle={idx === 0 && showTitle ? sectionTitle : undefined}
          attachToPrevious={idx > 0 || attachFirst}
        />
      ))}
    </div>
  );
}

function CompositionLayoutSection({ manage }: { manage: DetailItem }) {
  const extended = manage.compositions.some((composition) =>
    composition.entryKind === "spacer" || composition.dotAlign === "center" ||
    (composition.layerCount ?? 1) > 1 || composition.rowList.some((row) => (row.layerIndex ?? 0) > 0) || composition.remark != null
  );
  if (!extended) return <ManageDetailSection manage={manage} />;
  return <ExtendedCompositionLayoutSection manage={manage} />;
}

function ExtendedCompositionLayoutSection({ manage }: { manage: DetailItem }) {
  const firstFullIndex = manage.compositions.findIndex((composition) => composition.entryKind !== "spacer" && composition.displayType === "full");
  const legacyRemarkOwner = firstFullIndex >= 0 ? firstFullIndex : Math.max(0, manage.compositions.findIndex((composition) => composition.entryKind !== "spacer"));
  const firstRowIndex = manage.compositions.findIndex((composition) => composition.entryKind !== "spacer");
  const remarkFor = (composition: CompositionItem, index: number) =>
    composition.remark ?? (index === legacyRemarkOwner && manage.sectionRemarkEnabled ? manage.sectionRemark : null);
  const layerCountOf = (composition: CompositionItem) =>
    Math.max(1, composition.layerCount ?? 1, ...composition.rowList.map((row) => (row.layerIndex ?? 0) + 1));
  // The remark sits on the first layer, so a row is filled only when its last layer has no remark column.
  const rows = useRowFills(
    manage.compositions.length,
    !!manage.sectionWidthAlign,
    manage.compositions.map((composition, index) =>
      composition.entryKind !== "spacer" && (layerCountOf(composition) > 1 || !remarkFor(composition, index)))
  );
  return (
    <div>
      {manage.compositions.map((composition, index) => {
        if (composition.entryKind === "spacer") {
          return <div key={index} data-composition-spacer="true" style={{ height: CELL_HEIGHT }} />;
        }
        const remark = remarkFor(composition, index);
        const layerCount = layerCountOf(composition);
        // Neighbouring rows and layers each draw their own outer border; overlap them by 1px so they read as one table.
        const followsComposition = index > 0 && manage.compositions[index - 1].entryKind !== "spacer";
        return (
          <div key={index} style={{ display: "flex", justifyContent: composition.dotAlign === "center" ? "safe center" : "flex-start" }}>
            <div ref={rows.rowRef(index)} data-composition-row="true" style={{ display: "flex", width: "max-content" }}>
            {Array.from({ length: layerCount }, (_, layerIndex) => (
              <div key={layerIndex} data-composition-layer={layerIndex} style={{ flexShrink: 0, marginLeft: layerIndex > 0 ? -1 : 0 }}>
                <ManageDetailSection fillWidths={[layerIndex === layerCount - 1 ? rows.fills[index] ?? 0 : 0]} showTitle={index === firstRowIndex} attachFirst={followsComposition} manage={{
                  ...manage,
                  sectionRemarkEnabled: layerIndex === 0 && !!remark,
                  sectionRemark: layerIndex === 0 ? remark : null,
                  compositions: [{
                    ...composition,
                    // Layers 1+ show only their own 차호사진, never the first layer's.
                    compositionImagePath: layerIndex === 0 ? composition.compositionImagePath : composition.layerImagePaths?.[layerIndex] ?? null,
                    rowList: composition.rowList.filter((row) => (row.layerIndex ?? 0) === layerIndex),
                  }],
                }} />
              </div>
            ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface DotDetailContentProps {
  data: DotDetailData;
  lineName?: string | null;
}

export function DotDetailContent({ data, lineName }: DotDetailContentProps) {
  const { t } = useI18n();
  const defaultSelectedManageId =
    data.manageList.find((manage) => manage.isPinned)?.trainManageId ??
    data.manageList[0]?.trainManageId ??
    null;
  const [selectedManageIdState, setSelectedManageId] = useState<number | null>(defaultSelectedManageId);
  const topManageList = data.manageList.filter((manage) => manage.position !== "bottom");
  const bottomManageList = data.manageList.filter((manage) => manage.position === "bottom");
  const selectedManageId = data.manageList.some((manage) => manage.trainManageId === selectedManageIdState)
    ? selectedManageIdState
    : defaultSelectedManageId;

  const filteredDetailList = selectedManageId === null
    ? []
    : data.detailList.filter((d) => d.trainManageId === selectedManageId);

  const handleManageClick = (manage: ManageItem) => {
    setSelectedManageId(manage.trainManageId);
  };

  const renderManageFilterList = (manages: ManageItem[], placement: "top" | "bottom") => {
    if (manages.length === 0) {
      return null;
    }

    return (
      <ul className="rail-dot-operators" data-placement={placement}>
        {manages.map((manage) => (
          <li key={manage.trainManageId}>
            <button
              type="button"
              onClick={() => handleManageClick(manage)}
              aria-pressed={selectedManageId === manage.trainManageId}
            >
              <figure>
                {manage.filePath && <img
                  src={manage.filePath}
                  alt={t(manage.title)}
                />}
                <figcaption>
                  {t(manage.title)}
                  <br />
                  ({manage.year})
                </figcaption>
              </figure>
            </button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section className="rail-dot-detail">
      {lineName && <h1>{t(lineName)}</h1>}
      {renderManageFilterList(topManageList, "top")}
      {renderManageFilterList(bottomManageList, "bottom")}

      {/* 차량명칭란 sections stack without a gap; only a saved 줄 공백 separates them. */}
      <div className="rail-dot-strip" data-dot-sections="true" tabIndex={0} role="region" aria-label={t("차량 편성")}>
        {filteredDetailList.map((manage, index) => (
          <div key={`${manage.trainManageId}-${manage.sectionTitle ?? "default"}-${index}`} style={{ marginTop: index > 0 ? -1 : 0 }}>
            <CompositionLayoutSection manage={manage} />
          </div>
        ))}
      </div>
    </section>
  );
}
