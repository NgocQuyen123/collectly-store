export type AudienceType = "all" | "province" | "purchased";
export type CampaignStatus = "draft" | "scheduled" | "sending" | "sent" | "failed" | "cancelled";

export type CampaignAudience = { type: AudienceType; provinceIds: number[]; productIds: string[] };

export type Campaign = {
  _id: string;
  name: string;
  title: string;
  body: string;
  image?: string;
  link?: string;
  couponCode?: string;
  audience: CampaignAudience;
  sendWeb: boolean;
  sendEmail: boolean;
  scheduledAt?: string;
  status: CampaignStatus;
  sentAt?: string;
  recipientCount: number;
  emailCount: number;
  error?: string;
  createdAt: string;
};

export type CampaignInput = {
  name: string;
  title: string;
  body: string;
  image?: string;
  link?: string;
  couponCode?: string;
  audience: CampaignAudience;
  sendWeb: boolean;
  sendEmail: boolean;
  scheduledAt?: string;
  sendNow?: boolean;
};

export const CAMPAIGN_STATUS_TEXT: Record<CampaignStatus, string> = {
  draft: "Nháp",
  scheduled: "Đã hẹn giờ",
  sending: "Đang gửi",
  sent: "Đã gửi",
  failed: "Lỗi",
  cancelled: "Đã huỷ",
};

export const CAMPAIGN_STATUS_TONE = {
  draft: "gray",
  scheduled: "blue",
  sending: "yellow",
  sent: "green",
  failed: "red",
  cancelled: "gray",
} as const;

export const AUDIENCE_TEXT: Record<AudienceType, string> = {
  all: "Tất cả khách hàng",
  province: "Khách ở tỉnh/thành đã chọn",
  purchased: "Khách đã mua sản phẩm đã chọn",
};
