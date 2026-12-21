import {
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CartItemDto {
  @IsMongoId() productId: string;
  @IsString() @IsNotEmpty() @MaxLength(100) sku: string;
  @IsInt() @Min(1) @Max(100) quantity: number;
}

export class RemoveCartItemDto {
  @IsMongoId() productId: string;
  @IsString() @IsNotEmpty() @MaxLength(100) sku: string;
}

export class CartCouponDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mã giảm giá' })
  @MaxLength(30)
  code: string;
}
