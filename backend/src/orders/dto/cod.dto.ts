import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const COD_STATES = ['pending', 'matched', 'mismatch'] as const;
export type CodState = (typeof COD_STATES)[number];

export class CodQueryDto {
  @IsOptional() @IsIn(COD_STATES) state?: CodState;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsString() page?: string;
}

export class CodRowDto {
  /** Mã vận đơn ViettelPost hoặc mã đơn hàng. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  key: string;

  @IsInt()
  @Min(0)
  @Max(10_000_000_000)
  amount: number;
}

export class RecordCodDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => CodRowDto)
  rows: CodRowDto[];

  @IsOptional() @IsString() @MaxLength(100) reference?: string;
  @IsOptional() @IsDateString() remittedAt?: string;
}
