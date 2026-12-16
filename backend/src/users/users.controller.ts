import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { AddressDto } from './dto/address.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserAddressesService } from './user-addresses.service';
import { UsersService } from './users.service';
import 'multer';

/** Tài khoản của tôi (UC06) và sổ địa chỉ (UC07). */
@Controller('users/me')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly addresses: UserAddressesService,
  ) {}

  @Get()
  getProfile(@CurrentUser() user: TokenPayload) {
    return this.users.findById(user.sub);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: TokenPayload,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.users.updateProfile(user.sub, dto);
  }

  @Post('avatar')
  @UseInterceptors(FileInterceptor('file'))
  updateAvatar(
    @CurrentUser() user: TokenPayload,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.users.updateAvatar(user.sub, file);
  }

  @Get('addresses')
  listAddresses(@CurrentUser() user: TokenPayload) {
    return this.addresses.list(user.sub);
  }

  @Get('addresses/default')
  defaultAddress(@CurrentUser() user: TokenPayload) {
    return this.addresses.findDefault(user.sub);
  }

  @Post('addresses')
  addAddress(@CurrentUser() user: TokenPayload, @Body() dto: AddressDto) {
    return this.addresses.add(user.sub, dto);
  }

  @Patch('addresses/:id')
  updateAddress(
    @CurrentUser() user: TokenPayload,
    @Param('id') id: string,
    @Body() dto: AddressDto,
  ) {
    return this.addresses.update(user.sub, id, dto);
  }

  @Patch('addresses/:id/default')
  setDefaultAddress(
    @CurrentUser() user: TokenPayload,
    @Param('id') id: string,
  ) {
    return this.addresses.setDefault(user.sub, id);
  }

  @Delete('addresses/:id')
  removeAddress(@CurrentUser() user: TokenPayload, @Param('id') id: string) {
    return this.addresses.remove(user.sub, id);
  }
}
