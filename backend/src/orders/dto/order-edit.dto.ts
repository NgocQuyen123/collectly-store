import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DELIVERY_METHODS } from '../schemas/order.schema';
import { OrderItemDto, OrderShippingAddressDto } from './order-input.dto';

/** Khách sửa thông tin nhận hàng khi đơn chưa "Đang giao". */
export class CustomerEditOrderDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => OrderShippingAddressDto)
  shippingAddress?: OrderShippingAddressDto;

  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

/** Nhân viên sửa đơn chưa "Đang giao": người nhận, sản phẩm, giảm giá, phí ship, hình thức nhận hàng. */
export class AdminEditOrderDto extends CustomerEditOrderDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Đơn cần ít nhất 1 sản phẩm' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items?: OrderItemDto[];

  @IsOptional() @IsIn(DELIVERY_METHODS) deliveryMethod?: 'shipping' | 'pickup';

  /** Giảm giá (VND); bỏ trống = giữ mức giảm hiện tại. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  discount?: number;

  /** Ghi đè phí ship (VND); bỏ trống = giữ phí cũ hoặc tự tính lại khi đổi địa chỉ / sản phẩm. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  shippingFee?: number;

  /** Lý do sửa, ghi vào lịch sử đơn. */
  @IsOptional() @IsString() @MaxLength(300) reason?: string;
}
