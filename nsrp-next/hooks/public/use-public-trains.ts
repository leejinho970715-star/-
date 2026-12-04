import { useQuery } from "@tanstack/react-query";
import type { LineGroup, DotDetailData } from "@/types/railway";

export function useTrainLines() {
  return useQuery<{ groups: LineGroup[] }>({
    queryKey: ["public-trains", "lines"],
    queryFn: async () => {
      const response = await fetch("/api/public/trains/lines");
      if (!response.ok) throw new Error("Failed to fetch train lines");
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

export function useTrainLineDetail(trainLineId: string) {
  return useQuery<DotDetailData>({
    queryKey: ["public-trains", "line-detail", trainLineId],
    queryFn: async () => {
      const response = await fetch(`/api/public/trains/lines/${trainLineId}/detail`);
      if (!response.ok) throw new Error("Failed to fetch train line detail");
      return response.json();
    },
    enabled: !!trainLineId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
