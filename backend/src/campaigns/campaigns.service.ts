import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { MailService } from '../common/mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrderLookupService } from '../orders/order-lookup.service';
import { UsersService } from '../users/users.service';
import { campaignEmail } from './campaign-email';
import { CampaignAudienceDto, CampaignDto } from './dto/campaign.dto';
import { Campaign, CampaignDocument } from './schemas/campaign.schema';

/** Chiến dịch khuyến mãi (UC37): chọn đối tượng, kênh gửi, gửi ngay hoặc hẹn giờ. */
@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  constructor(
    @InjectModel(Campaign.name)
    private readonly campaigns: Model<CampaignDocument>,
    private readonly users: UsersService,
    private readonly orders: OrderLookupService,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  list() {
    return this.campaigns.find().sort({ createdAt: -1 }).limit(100).lean();
  }

  async previewAudience(audience: CampaignAudienceDto) {
    return { count: (await this.resolveAudience(audience)).length };
  }

  async create(dto: CampaignDto, actorId: string) {
    this.validate(dto);
    const [actor] = await this.users.findContacts([actorId]);
    const created = await this.campaigns.create({
      ...this.toDocument(dto),
      status: dto.scheduledAt && !dto.sendNow ? 'scheduled' : 'draft',
      createdBy: actor?.name,
    });
    if (dto.sendNow) return this.send(created._id.toString());
    return created.toObject();
  }

  async update(id: string, dto: CampaignDto) {
    this.validate(dto);
    const campaign = await this.findOrFail(id);
    if (!['draft', 'scheduled', 'failed'].includes(campaign.status))
      throw new ConflictException('Chiến dịch đã gửi, không thể sửa.');
    const updated = await this.campaigns
      .findByIdAndUpdate(
        id,
        {
          $set: {
            ...this.toDocument(dto),
            status: dto.scheduledAt && !dto.sendNow ? 'scheduled' : 'draft',
          },
        },
        { new: true },
      )
      .lean();
    if (dto.sendNow) return this.send(id);
    return updated;
  }

  async cancel(id: string) {
    const updated = await this.campaigns
      .findOneAndUpdate(
        { _id: id, status: { $in: ['draft', 'scheduled'] } },
        { $set: { status: 'cancelled' } },
        { new: true },
      )
      .lean();
    if (!updated)
      throw new ConflictException(
        'Chỉ huỷ được chiến dịch nháp hoặc đang hẹn giờ.',
      );
    return updated;
  }

  /** Gửi chiến dịch (nguyên tử: chỉ một tiến trình được gửi). Không có người nhận → 400 (UC37 ngoại lệ). */
  async send(id: string) {
    const campaign = await this.findOrFail(id);
    const recipients = await this.resolveAudience({
      type: campaign.audience.type,
      provinceIds: campaign.audience.provinceIds,
      productIds: campaign.audience.productIds.map((item) => item.toString()),
    });
    if (!recipients.length) {
      if (campaign.status === 'scheduled') {
        await this.campaigns.updateOne(
          { _id: campaign._id },
          { $set: { status: 'failed', error: 'Không có khách hàng phù hợp' } },
        );
      }
      throw new BadRequestException(
        'Không có khách hàng nào phù hợp với đối tượng đã chọn.',
      );
    }
    const claimed = await this.campaigns
      .findOneAndUpdate(
        {
          _id: campaign._id,
          status: { $in: ['draft', 'scheduled', 'failed'] },
        },
        {
          $set: { status: 'sending', recipientCount: recipients.length },
          $unset: { error: 1 },
        },
        { new: true },
      )
      .lean();
    if (!claimed)
      throw new ConflictException('Chiến dịch đang được gửi hoặc đã gửi.');

    try {
      if (claimed.sendWeb) {
        await this.notifications.notifyMany(recipients, {
          type: 'promotion',
          title: claimed.title,
          body:
            claimed.body +
            (claimed.couponCode ? ` Nhập mã ${claimed.couponCode}.` : ''),
          link: claimed.link || '/san-pham',
          image: claimed.image,
          campaignId: claimed._id,
        });
      }
      const emailCount = claimed.sendEmail
        ? await this.sendEmails(recipients, claimed)
        : 0;
      return this.campaigns
        .findByIdAndUpdate(
          claimed._id,
          { $set: { status: 'sent', sentAt: new Date(), emailCount } },
          { new: true },
        )
        .lean();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Lỗi không xác định';
      await this.campaigns.updateOne(
        { _id: claimed._id },
        { $set: { status: 'failed', error: message } },
      );
      throw error;
    }
  }

  /** Chiến dịch hẹn giờ đã tới giờ gửi (job nền). */
  findDue() {
    return this.campaigns
      .find(
        { status: 'scheduled', scheduledAt: { $lte: new Date() } },
        { _id: 1 },
      )
      .limit(10)
      .lean();
  }

  private async sendEmails(userIds: string[], campaign: Campaign) {
    if (!this.mail.isConfigured()) {
      this.logger.warn('SMTP chưa cấu hình, bỏ qua kênh email của chiến dịch.');
      return 0;
    }
    const base = (
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000'
    )
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');
    const link = campaign.link?.startsWith('http')
      ? campaign.link
      : `${base}${campaign.link || '/san-pham'}`;
    let sent = 0;
    for (let index = 0; index < userIds.length; index += 100) {
      const contacts = await this.users.findContacts(
        userIds.slice(index, index + 100),
      );
      for (const contact of contacts) {
        if (!contact.email) continue;
        if (
          await this.mail.trySend(campaignEmail(contact.email, campaign, link))
        )
          sent += 1;
      }
    }
    return sent;
  }

  private async resolveAudience(audience: CampaignAudienceDto) {
    if (audience.type === 'province') {
      if (!audience.provinceIds?.length)
        throw new BadRequestException('Vui lòng chọn ít nhất một tỉnh/thành.');
      return this.users.findActiveCustomerIds(audience.provinceIds);
    }
    const active = await this.users.findActiveCustomerIds();
    if (audience.type === 'purchased') {
      const buyers = new Set(await this.orders.buyerIds(audience.productIds));
      return active.filter((id) => buyers.has(id));
    }
    return active;
  }

  private validate(dto: CampaignDto) {
    if (!dto.sendWeb && !dto.sendEmail)
      throw new BadRequestException('Vui lòng chọn ít nhất một kênh gửi.');
    if (dto.scheduledAt && !dto.sendNow && dto.scheduledAt <= new Date()) {
      throw new BadRequestException('Thời gian hẹn gửi phải ở tương lai.');
    }
  }

  private toDocument(dto: CampaignDto) {
    return {
      name: dto.name.trim(),
      title: dto.title.trim(),
      body: dto.body.trim(),
      image: dto.image,
      link: dto.link?.trim(),
      couponCode: dto.couponCode?.trim().toUpperCase() || undefined,
      audience: {
        type: dto.audience.type,
        provinceIds: dto.audience.provinceIds ?? [],
        productIds: (dto.audience.productIds ?? []).map(
          (id) => new Types.ObjectId(id),
        ),
      },
      sendWeb: dto.sendWeb,
      sendEmail: dto.sendEmail,
      scheduledAt: dto.sendNow ? undefined : dto.scheduledAt,
    };
  }

  private async findOrFail(id: string) {
    const campaign = isValidObjectId(id)
      ? await this.campaigns.findById(id).lean()
      : null;
    if (!campaign) throw new NotFoundException('Không tìm thấy chiến dịch');
    return campaign;
  }
}
