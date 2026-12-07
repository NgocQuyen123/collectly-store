import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class PaymentItemDto {
  @IsMongoId()
  productId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  sku: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  quantity: number;
}

export class PaymentShippingAddressDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  receiver: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  detail: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  provinceId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  provinceName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  districtId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  wardId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  wardName?: string;
}

export class PaymentShippingOptionDto {
  @IsOptional()
  @IsIn(['nlp', 'ids'])
  mode?: 'nlp' | 'ids';

  @IsOptional()
  @IsString()
  @MaxLength(50)
  orderService?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  serviceName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  orderServiceAdd?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  receiverProvince?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  receiverDistrict?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  receiverWard?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productWeight?: number;

  @IsOptional()
  @IsIn(['TH', 'HH'])
  productType?: 'TH' | 'HH';

  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  nationalType?: 0 | 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productLength?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productWidth?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productHeight?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  senderAddress?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  senderProvince?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  senderDistrict?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  senderWard?: number;
}

export class CreatePaymentDto {
  @IsOptional()
  @IsMongoId()
  orderId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => PaymentItemDto)
  items?: PaymentItemDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentShippingAddressDto)
  shippingAddress?: PaymentShippingAddressDto;

  @IsOptional()
  @IsIn(['bank', 'cod'])
  paymentMethod?: 'bank' | 'cod';

  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentShippingOptionDto)
  shipping?: PaymentShippingOptionDto;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  source?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
