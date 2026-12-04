/**
 * 공개 읽기 전용 API 응답용 CDN 캐시 헤더.
 * Vercel 엣지에서 60초 캐시, 만료 후 5분간은 이전 응답을 주면서 백그라운드 갱신.
 * 성공 응답에만 붙인다 (에러/폴백 응답은 캐시하지 않음).
 */
export const PUBLIC_CDN_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
} as const;
