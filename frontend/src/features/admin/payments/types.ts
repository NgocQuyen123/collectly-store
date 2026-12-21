export type MatchStatus = "matched" | "underpaid" | "overpaid" | "late" | "unmatched";

export type Transaction = {
  _id: string;
  transactionId: string;
  status: string;
  matchStatus?: MatchStatus;
  amount?: number;
  content?: string;
  transactionAt?: string;
  code?: string;
  transferType?: string;
  note?: string;
  assignedBy?: string;
  error?: string;
  createdAt: string;
};

export type TransactionPage = {
  data: Transaction[];
  total: number;
  page: number;
  limit: number;
  counts: Partial<Record<MatchStatus, { count: number; amount: number }>>;
};

export const MATCH_TEXT: Record<MatchStatus, string> = {
  matched: "Khớp đơn",
  underpaid: "Thiếu tiền",
  overpaid: "Thừa tiền",
  late: "Trả sau hạn",
  unmatched: "Không khớp đơn",
};

export const MATCH_TONE = { matched: "green", underpaid: "yellow", overpaid: "yellow", late: "red", unmatched: "red" } as const;
