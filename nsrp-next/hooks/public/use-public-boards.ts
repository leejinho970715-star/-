import { useQuery } from "@tanstack/react-query";
import { publicResource } from "@/lib/pages-preview";

interface RecentBoard {
  boardId: number;
  title: string | null;
  content: string | null;
  regDt: string;
  isPinned: boolean;
}

export function useRecentBoards(limit = 5) {
  return useQuery<{ boards: RecentBoard[] }>({
    queryKey: ["public-boards", "recent", limit],
    queryFn: async () => {
      const response = await fetch(publicResource(`/api/public/boards/recent?type=NOTICE&limit=${limit}`, "recent-notices"));
      if (!response.ok) throw new Error("Failed to fetch recent boards");
      return response.json();
    },
  });
}
