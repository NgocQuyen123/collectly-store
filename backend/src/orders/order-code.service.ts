import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  generateOrderCode,
  isOrderCode,
  saveWithUniqueCode,
} from './order-code';

/** Cấp mã đơn hàng duy nhất theo tiền tố cấu hình `ORDER_PREFIX`. */
@Injectable()
export class OrderCodeService {
  constructor(private readonly config: ConfigService) {}

  get prefix() {
    return this.config.get<string>('ORDER_PREFIX') || 'DH';
  }

  isValid(code: string) {
    return isOrderCode(code, this.prefix);
  }

  /** Gọi `save` với mã mới cho tới khi không trùng; hết lượt thử thì báo 409. */
  async saveWithUniqueCode(save: (code: string) => Promise<void>) {
    const code = await saveWithUniqueCode(
      () => generateOrderCode(this.prefix),
      save,
    );
    if (!code)
      throw new ConflictException(
        'Không thể tạo mã đơn hàng duy nhất. Vui lòng thử lại.',
      );
    return code;
  }
}
