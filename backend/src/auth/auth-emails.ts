import type { MailMessage } from '../common/mail/mail.service';
import { emailLayout, escapeHtml } from '../common/mail/email-layout';

/** Email chứa mã OTP đặt lại mật khẩu (UC05). */
export function passwordResetEmail(
  to: string,
  name: string,
  code: string,
): MailMessage {
  return {
    to,
    subject: 'Mã xác minh đặt lại mật khẩu Apple',
    text: `Xin chào ${name}, mã xác minh đặt lại mật khẩu của bạn là ${code}. Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.`,
    html: emailLayout(
      'Đặt lại mật khẩu',
      `<p>Xin chào ${escapeHtml(name)},</p><p>Mã xác minh của bạn:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px">${code}</p><p>Mã có hiệu lực trong 10 phút.</p>`,
    ),
  };
}

/** Mã đăng nhập bước 2 cho tài khoản quản trị (bật trong Cài đặt chung). */
export function loginCodeEmail(
  to: string,
  name: string,
  code: string,
): MailMessage {
  return {
    to,
    subject: 'Mã đăng nhập trang quản trị',
    text: `Xin chào ${name}, mã đăng nhập trang quản trị của bạn là ${code}. Mã có hiệu lực trong 10 phút. Nếu không phải bạn đang đăng nhập, hãy đổi mật khẩu ngay.`,
    html: emailLayout(
      'Mã đăng nhập',
      `<p>Xin chào ${escapeHtml(name)},</p><p>Mã đăng nhập trang quản trị của bạn:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px">${code}</p><p>Mã có hiệu lực trong 10 phút. Nếu không phải bạn đang đăng nhập, hãy đổi mật khẩu ngay.</p>`,
    ),
  };
}

/** Email chứa đường dẫn xác thực tài khoản (UC02). */
export function verificationEmail(
  to: string,
  name: string,
  link: string,
): MailMessage {
  return {
    to,
    subject: 'Xác thực email tài khoản Apple',
    text: `Xin chào ${name}, hãy mở đường dẫn sau để xác thực email (hết hạn sau 24 giờ): ${link}`,
    html: emailLayout(
      'Xác thực email',
      `<p>Xin chào ${escapeHtml(name)},</p><p>Cảm ơn bạn đã đăng ký Apple. Nhấn nút bên dưới để kích hoạt tài khoản (hết hạn sau 24 giờ).</p><p><a href="${escapeHtml(link)}" style="display:inline-block;background:#0071e3;color:#fff;padding:12px 22px;border-radius:980px;text-decoration:none">Xác thực email</a></p>`,
    ),
  };
}
