import { emailLayout, escapeHtml } from '../common/mail/email-layout';
import type { MailMessage } from '../common/mail/mail.service';

export function campaignEmail(
  to: string,
  campaign: {
    title: string;
    body: string;
    image?: string;
    couponCode?: string;
  },
  link: string,
): MailMessage {
  const image = campaign.image
    ? `<p><img src="${escapeHtml(campaign.image)}" alt="" style="width:100%;border-radius:18px"></p>`
    : '';
  const coupon = campaign.couponCode
    ? `<p style="font-size:14px">Mã ưu đãi: <strong style="font-size:18px;letter-spacing:2px">${escapeHtml(campaign.couponCode)}</strong></p>`
    : '';
  return {
    to,
    subject: campaign.title,
    text: `${campaign.body}${campaign.couponCode ? ` Mã ưu đãi: ${campaign.couponCode}.` : ''} ${link}`,
    html: emailLayout(
      campaign.title,
      `${image}<p>${escapeHtml(campaign.body)}</p>${coupon}<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#0071e3;color:#fff;padding:12px 22px;border-radius:980px;text-decoration:none">Mua ngay</a></p>`,
    ),
  };
}
