import { ArrayMinSize, IsArray, IsMongoId } from 'class-validator';

/** ID các tài khoản được chọn để xóa hàng loạt trong trang quản trị. */
export class DeleteAccountsDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsMongoId({ each: true })
  ids: string[];
}
