import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class UpdateStoreProfileDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên đơn vị bán hàng' })
  @MaxLength(200)
  name: string;

  @IsString()
  @Matches(/^(\d{10}(-\d{3})?)?$/, {
    message: 'Mã số thuế gồm 10 chữ số, hoặc 10 chữ số kèm -XXX',
  })
  taxCode: string;

  @IsString() @MaxLength(300) address: string;
  @IsString() @MaxLength(30) phone: string;

  @ValidateIf((dto: UpdateStoreProfileDto) => dto.email !== '')
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @IsString() @MaxLength(200) bankAccount: string;
}
