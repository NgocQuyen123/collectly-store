import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsMongoId,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  OrderItemDto,
  OrderShippingAddressDto,
  OrderShippingOptionDto,
} from '../../orders/dto/order-input.dto';

/** Body của POST /payments: tạo đơn mới (items) hoặc thanh toán lại đơn có sẵn (orderId). */
export class CreatePaymentDto {
  @IsOptional()
  @IsMongoId()
  orderId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items?: OrderItemDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => OrderShippingAddressDto)
  shippingAddress?: OrderShippingAddressDto;

  @IsOptional()
  @IsIn(['bank', 'cod'])
  paymentMethod?: 'bank' | 'cod';

  @IsOptional()
  @ValidateNested()
  @Type(() => OrderShippingOptionDto)
  shipping?: OrderShippingOptionDto;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  couponCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  source?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
