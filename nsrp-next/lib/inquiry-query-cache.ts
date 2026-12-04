import type { QueryClient } from "@tanstack/react-query";

export async function clearInquiryQueryCache(queryClient: QueryClient) {
  await queryClient.cancelQueries({ queryKey: ["public-inquiry"] });
  queryClient.removeQueries({ queryKey: ["public-inquiry"] });
}
