import { Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { RefundBankAccountDto } from '../../refunds/dto/refund.dto';
import { ORDER_STATUSES } from '../order-status';

export const CUSTOMER_CANCEL_REASONS = [
  'Đổi ý, không muốn mua nữa',
  'Muốn đổi địa chỉ / thông tin nhận hàng',
  'Muốn đổi sản phẩm / thêm mã giảm giá',
  'Tìm được giá tốt hơn',
  'Thời gian giao hàng quá lâu',
  'Lý do khác',
];

export class CustomerOrdersQueryDto {
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  page?: string;
}

export class CancelOrderDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn lý do huỷ đơn' })
  @MaxLength(300)
  reason: string;

  /** Bắt buộc khi đơn đã thanh toán chuyển khoản (UC16 bước 5). */
  @IsOptional()
  @ValidateNested()
  @Type(() => RefundBankAccountDto)
  refundAccount?: RefundBankAccountDto;
}
