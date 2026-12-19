import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';
import { MailService, type MailMessage } from './mail.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

describe('MailService SMTP acceptance', () => {
  let log: jest.SpyInstance;
  const recipient = 'customer@example.com';
  const message: MailMessage = {
    to: recipient,
    subject: 'Xác thực email tài khoản Apple',
    text: 'verification-body-not-for-logs',
    html: '<p>verification-body-not-for-logs</p>',
  };
  const values: Record<string, string> = {
    SMTP_HOST: 'smtp.example.com',
    SMTP_USER: 'sender@example.com',
    SMTP_PASSWORD: 'test-app-password',
    SMTP_FROM: 'sender@example.com',
  };

  function setup(overrides: Partial<SMTPTransport.SentMessageInfo> = {}) {
    const receipt: SMTPTransport.SentMessageInfo = {
      envelope: { from: 'sender@example.com', to: [recipient] },
      messageId: '<delivery-id@example.com>',
      accepted: [recipient],
      rejected: [],
      envelopeTime: 0,
      messageTime: 0,
      messageSize: 0,
      response: '250 2.0.0 OK queued',
      ...overrides,
    };
    const sendMail = jest.fn().mockResolvedValue(receipt);
    jest
      .mocked(nodemailer.createTransport)
      .mockReturnValue({ sendMail } as never);
    const config = {
      get: (key: string) => values[key],
    } as unknown as ConfigService;
    return { service: new MailService(config), sendMail };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it('logs a searchable message ID and masked recipient without message content or credentials', async () => {
    const { service } = setup();
    await expect(service.trySend(message)).resolves.toBe(true);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('messageId=<delivery-id@example.com>'),
    );
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining(
        'recipient=c***@example.com; accepted=1; rejected=0; responseCode=250',
      ),
    );
    const logs = JSON.stringify(log.mock.calls);
    expect(logs).not.toContain(recipient);
    expect(logs).not.toContain(message.text);
    expect(logs).not.toContain(values.SMTP_PASSWORD);
  });

  it('fails when SMTP resolves but rejects the intended recipient', async () => {
    const { service } = setup({ accepted: [], rejected: [recipient] });
    await expect(service.trySend(message)).resolves.toBe(false);
    expect(log).not.toHaveBeenCalled();
  });

  it('does not treat acceptance of a different address as acceptance of the intended recipient', async () => {
    const { service } = setup({ accepted: ['someone-else@example.com'] });
    await expect(service.send(message)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('compares the submitted recipient with SMTP acceptance without surrounding whitespace or case differences', async () => {
    const { service } = setup({ accepted: ['CUSTOMER@EXAMPLE.COM'] });
    await expect(
      service.trySend({ ...message, to: ` ${recipient} ` }),
    ).resolves.toBe(true);
  });

  it('keeps SMTP authentication failures as unsuccessful sends', async () => {
    const { service, sendMail } = setup();
    sendMail.mockRejectedValue(new Error('535 BadCredentials'));
    await expect(service.trySend(message)).resolves.toBe(false);
    expect(log).not.toHaveBeenCalled();
  });

  it('rejects missing SMTP configuration before attempting delivery', async () => {
    const { sendMail } = setup();
    const config = { get: () => undefined } as unknown as ConfigService;
    await expect(new MailService(config).send(message)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(sendMail).not.toHaveBeenCalled();
  });
});
