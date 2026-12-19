import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { DELIVERY_METHODS, ORDER_CHANNELS } from '../schemas/order.schema';
import { OrderItemDto, OrderShippingAddressDto } from './order-input.dto';

/** Ô tìm khách / sản phẩm trên màn tạo đơn thủ công. */
export class ManualSearchDto {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
}

export class ManualOrderCustomerDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên khách hàng' })
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập SĐT khách hàng' })
  @MaxLength(20)
  phone: string;

  @IsOptional()
  @ValidateIf((dto: ManualOrderCustomerDto) => !!dto.email)
  @IsEmail({}, { message: 'Email khách hàng không hợp lệ' })
  email?: string;
}

/** Xem trước tiền đơn tạo tay (chưa cần thông tin khách). */
export class ManualOrderQuoteDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Đơn cần ít nhất 1 sản phẩm' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsIn(DELIVERY_METHODS) deliveryMethod: 'shipping' | 'pickup';

  @ValidateIf((dto: ManualOrderQuoteDto) => dto.deliveryMethod === 'shipping')
  @ValidateNested()
  @Type(() => OrderShippingAddressDto)
  shippingAddress?: OrderShippingAddressDto;

  @IsIn(['cod', 'bank']) paymentMethod: 'cod' | 'bank';

  /** Giảm giá thêm do nhân viên quyết định (VND). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  discount?: number;

  /** Ghi đè phí ship (VND); bỏ trống = tự tính như khách đặt trên web. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  shippingFee?: number;
}

/** Nhân viên tạo đơn cho khách gọi điện / nhắn Zalo / mua tại quầy. */
export class CreateManualOrderDto extends ManualOrderQuoteDto {
  /** Khách đã có tài khoản; bỏ trống thì dùng `customer` (tìm theo email/SĐT hoặc tạo mới). */
  @IsOptional() @IsMongoId() customerId?: string;

  @ValidateIf((dto: CreateManualOrderDto) => !dto.customerId)
  @ValidateNested()
  @Type(() => ManualOrderCustomerDto)
  customer?: ManualOrderCustomerDto;

  @IsIn(ORDER_CHANNELS.filter((channel) => channel !== 'web'))
  channel: 'phone' | 'zalo' | 'facebook' | 'store' | 'other';

  /** Khách đã trả tiền (chuyển khoản trước / trả tiền mặt tại quầy). */
  @IsBoolean() paid: boolean;

  /** Xác nhận đơn ngay (bỏ qua bước "Chờ xác nhận"). */
  @IsBoolean() confirm: boolean;

  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
