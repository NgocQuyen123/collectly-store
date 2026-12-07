import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class SmtpMailerService {
  constructor(private readonly config: ConfigService) {}

  async sendPasswordResetCode(email: string, name: string, code: string) {
    const host = this.config.get<string>('SMTP_HOST');
    const user = this.config.get<string>('SMTP_USER');
    // Google displays App Passwords grouped with spaces; SMTP auth needs the compact value.
    const password = this.config
      .get<string>('SMTP_PASSWORD')
      ?.replace(/\s/g, '');
    const port = Number(this.config.get<string>('SMTP_PORT') || 465);
    const from = this.config.get<string>('SMTP_FROM') || user;
    if (!host || !user || !password || !from || !Number.isInteger(port)) {
      throw new ServiceUnavailableException(
        'SMTP chưa được cấu hình. Hãy kiểm tra các biến SMTP trong backend/.env.',
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: this.config.get<string>('SMTP_SECURE') !== 'false',
      auth: { user, pass: password },
    });

    await transporter.sendMail({
      from: { name: 'Collectly Store', address: from },
      to: email,
      subject: 'Mã xác minh đặt lại mật khẩu Collectly',
      text: `Xin chào ${name}, mã xác minh đặt lại mật khẩu của bạn là ${code}. Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#20241f"><p>Xin chào ${escapeHtml(name)},</p><p>Mã xác minh đặt lại mật khẩu Collectly của bạn:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px;padding:12px 0">${code}</p><p>Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p></div>`,
    });
  }
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  );
}
