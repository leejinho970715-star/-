export interface Board {
  board_id: number;
  attach_id: string | null;
  title: string | null;
  content: string | null;
  board_type: string | null;
  dot_type: string | null;
  line_type: string | null;
  email: string | null;
  phone_num: string | null;
  views: number | null;
  answer_yn: boolean | null;
  is_checked: boolean;
  reg_id: string | null;
  reg_dt: string;
  upd_id: string | null;
  upd_dt: string;
  is_pinned?: boolean;
  pin_order?: number | null;
}

export interface BoardListItem {
  board_id: number;
  title: string | null;
  board_type: string | null;
  reg_id: string | null;
  reg_dt: string;
  views: number | null;
  is_pinned?: boolean;
  pin_order?: number | null;
}

export interface BoardDetail extends Board {
  attachments?: {
    attach_id?: number;
    attachId?: number;
    file_name?: string;
    fileName?: string;
    public_url?: string;
    publicUrl?: string;
    download_url?: string;
    downloadUrl?: string;
  }[];
}

export type InquiryStatus = "pending" | "repair" | "rejected" | "on_hold";

export interface InquiryListItem {
  boardId: number;
  title: string;
  authorName: string;
  status: InquiryStatus;
  regDt: string;
}

export interface InquiryComment {
  commentId: number;
  nickname: string;
  content: string;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InquiryDetail {
  boardId: number;
  title: string;
  content: string;
  authorName: string;
  status: InquiryStatus;
  regDt: string;
  attachments: NonNullable<BoardDetail["attachments"]>;
  comments: InquiryComment[];
}

export interface PaginationInfo {
  pageNo: number;
  totalRecordCount: number;
  totalPageCount: number;
  pageStartNo: number;
  pageEndNo: number;
  pageSize: number;
}
