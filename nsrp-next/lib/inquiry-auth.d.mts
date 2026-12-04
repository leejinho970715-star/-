export const INQUIRY_ACCESS_COOKIE: "inquiry-access";

export interface InquiryAccessPayload {
  boardIds: number[];
  expiresAt: number;
}

export function deriveInquiryTitle(content: string): string;
export function createInquiryAccessToken(
  boardIds: number[],
  secret: string,
  expiresAt: number
): string;
export function readInquiryAccessToken(
  token: string | undefined,
  secret: string,
  now?: number
): InquiryAccessPayload | null;
