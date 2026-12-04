export interface NoticeOrderClause {
  column: "is_pinned" | "pin_order" | "reg_dt";
  ascending: boolean;
  nullsFirst?: boolean;
}

export const NOTICE_ORDER: NoticeOrderClause[] = [
  { column: "is_pinned", ascending: false },
  { column: "pin_order", ascending: true, nullsFirst: false },
  { column: "reg_dt", ascending: false },
];
