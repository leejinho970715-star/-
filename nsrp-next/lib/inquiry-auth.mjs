import { createHmac, timingSafeEqual } from "node:crypto";

export const INQUIRY_ACCESS_COOKIE = "inquiry-access";

const encode = (value) => Buffer.from(value).toString("base64url");
const sign = (value, secret) =>
  createHmac("sha256", secret).update(value).digest("base64url");

export function deriveInquiryTitle(content) {
  const firstLine = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);

  return (firstLine || "제작의뢰").slice(0, 80);
}

export function createInquiryAccessToken(boardIds, secret, expiresAt) {
  const uniqueBoardIds = [...new Set(boardIds)]
    .filter((id) => Number.isSafeInteger(id) && id > 0)
    .sort((a, b) => a - b);
  const encodedPayload = encode(JSON.stringify({ boardIds: uniqueBoardIds, expiresAt }));

  return `${encodedPayload}.${sign(encodedPayload, secret)}`;
}

export function readInquiryAccessToken(token, secret, now = Date.now()) {
  if (!token || !secret) return null;

  const [encodedPayload, signature, extra] = token.split(".");
  if (!encodedPayload || !signature || extra) return null;

  const expectedSignature = sign(encodedPayload, secret);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    actualBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (!Array.isArray(payload.boardIds) || !Number.isFinite(payload.expiresAt)) return null;
    if (payload.expiresAt < now) return null;

    const boardIds = payload.boardIds.filter(
      (id) => Number.isSafeInteger(id) && id > 0
    );
    if (boardIds.length !== payload.boardIds.length) return null;

    return { boardIds, expiresAt: payload.expiresAt };
  } catch {
    return null;
  }
}
