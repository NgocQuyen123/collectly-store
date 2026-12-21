import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';
import { Brand, BrandDocument } from './schemas/brand.schema';
import 'multer';

/** CRUD thương hiệu (UC25). Xoá thương hiệu (cần kiểm tra sản phẩm) nằm ở module catalog. */
@Injectable()
export class BrandsService {
  constructor(
    @InjectModel(Brand.name) private readonly brands: Model<BrandDocument>,
    private readonly cloudinary: CloudinaryService,
  ) {}

  uploadLogo(file?: Express.Multer.File) {
    return this.cloudinary.uploadImage(file, 'collectly-store/brands');
  }

  findAll() {
    return this.brands.find().sort({ name: 1 }).lean();
  }

  async findByIdOrNull(id: string) {
    if (!isValidObjectId(id)) return null;
    return this.brands.findById(id).lean();
  }

  async create(dto: CreateBrandDto) {
    try {
      return await this.brands.create(dto);
    } catch (error) {
      if (isDuplicateKey(error))
        throw new ConflictException('Slug thương hiệu đã tồn tại');
      throw error;
    }
  }

  async update(id: string, dto: UpdateBrandDto) {
    try {
      const brand = await this.brands
        .findByIdAndUpdate(
          id,
          { $set: dto },
          { new: true, runValidators: true },
        )
        .lean();
      if (!brand) throw new NotFoundException('Không tìm thấy thương hiệu');
      return brand;
    } catch (error) {
      if (isDuplicateKey(error))
        throw new ConflictException('Slug thương hiệu đã tồn tại');
      throw error;
    }
  }

  async remove(id: string) {
    const brand = isValidObjectId(id)
      ? await this.brands.findByIdAndDelete(id).lean()
      : null;
    if (!brand) throw new NotFoundException('Không tìm thấy thương hiệu');
    return { deleted: true };
  }
}
