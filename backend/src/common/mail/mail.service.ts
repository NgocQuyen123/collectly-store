import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

/** Gửi email qua SMTP (cấu hình SMTP_* trong backend/.env). */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  isConfigured() {
    return Boolean(this.transportOptions());
  }

  async send(message: MailMessage) {
    const options = this.transportOptions();
    if (!options) {
      throw new ServiceUnavailableException(
        'SMTP chưa được cấu hình. Hãy kiểm tra các biến SMTP trong backend/.env.',
      );
    }
    const transporter = nodemailer.createTransport(options.transport);
    const result: SMTPTransport.SentMessageInfo = await transporter.sendMail({
      from: { name: 'Apple', address: options.from },
      ...message,
    });
    const recipient = message.to.trim().toLowerCase();
    const accepted = result.accepted.some(
      (address) => address.trim().toLowerCase() === recipient,
    );
    if (!accepted) {
      throw new ServiceUnavailableException(
        'Máy chủ SMTP chưa chấp nhận địa chỉ nhận email.',
      );
    }
    const maskedRecipient = recipient.replace(/^([^@])[^@]*(?=@)/, '$1***');
    const responseCode = result.response.match(/^\d{3}/)?.[0] ?? 'không rõ';
    this.logger.log(
      `SMTP: messageId=${result.messageId}; recipient=${maskedRecipient}; accepted=${result.accepted.length}; rejected=${result.rejected.length}; responseCode=${responseCode}. Chưa xác nhận thư đã vào hộp thư.`,
    );
  }

  /** Gửi nhưng không ném lỗi: dùng cho email phụ (xác nhận đơn, khuyến mãi). */
  async trySend(message: MailMessage) {
    try {
      await this.send(message);
      return true;
    } catch (error) {
      this.logger.warn(
        `Không gửi được email "${message.subject}": ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      return false;
    }
  }

  private transportOptions() {
    const host = this.config.get<string>('SMTP_HOST');
    const user = this.config.get<string>('SMTP_USER');
    // Google hiển thị App Password có dấu cách; SMTP cần giá trị liền.
    const password = this.config
      .get<string>('SMTP_PASSWORD')
      ?.replace(/\s/g, '');
    const port = Number(this.config.get<string>('SMTP_PORT') || 465);
    const from = this.config.get<string>('SMTP_FROM') || user;
    if (!host || !user || !password || !from || !Number.isInteger(port))
      return null;
    return {
      from,
      transport: {
        host,
        port,
        secure: this.config.get<string>('SMTP_SECURE') !== 'false',
        auth: { user, pass: password },
      },
    };
  }
}
