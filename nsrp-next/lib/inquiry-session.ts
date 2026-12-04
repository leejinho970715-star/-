import type { NextRequest } from "next/server";
import {
  INQUIRY_ACCESS_COOKIE,
  createInquiryAccessToken,
  readInquiryAccessToken,
} from "@/lib/inquiry-auth.mjs";

export { INQUIRY_ACCESS_COOKIE };

export const INQUIRY_ACCESS_MAX_AGE_SECONDS = 60 * 60 * 24;

function getInquirySecret() {
  const secret = process.env.INQUIRY_AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Inquiry auth secret is not configured");
  return secret;
}

export function issueInquiryAccessToken(boardIds: number[]) {
  return createInquiryAccessToken(
    boardIds,
    getInquirySecret(),
    Date.now() + INQUIRY_ACCESS_MAX_AGE_SECONDS * 1_000
  );
}

export function getAuthorizedInquiryIds(request: NextRequest) {
  const token = request.cookies.get(INQUIRY_ACCESS_COOKIE)?.value;
  return readInquiryAccessToken(token, getInquirySecret())?.boardIds ?? [];
}

export function canAccessInquiry(request: NextRequest, boardId: number) {
  return getAuthorizedInquiryIds(request).includes(boardId);
}
