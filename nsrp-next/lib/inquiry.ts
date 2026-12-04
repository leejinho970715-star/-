export const INQUIRY_STATUSES = ["pending", "repair", "rejected", "on_hold"] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  pending: "대기",
  repair: "수리",
  rejected: "반려",
  on_hold: "보류",
};

export function isInquiryStatus(value: unknown): value is InquiryStatus {
  return typeof value === "string" && INQUIRY_STATUSES.includes(value as InquiryStatus);
}
