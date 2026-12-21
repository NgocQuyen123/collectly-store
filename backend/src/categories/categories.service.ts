import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { Category, CategoryDocument } from './schemas/category.schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import 'multer';

const CATEGORY_IMAGE_FOLDER = 'collectly-store/categories';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name)
    private readonly categories: Model<CategoryDocument>,
    private readonly cloudinary: CloudinaryService,
  ) {}

  uploadImage(file?: Express.Multer.File) {
    return this.cloudinary.uploadImage(file, CATEGORY_IMAGE_FOLDER);
  }

  findAll() {
    return this.categories.find().sort({ order: 1, name: 1 }).lean();
  }

  async findOne(id: string) {
    const category = await this.categories.findById(id).lean();
    if (!category) throw new NotFoundException('Không tìm thấy danh mục');
    return category;
  }

  /** Dùng cho module khác: trả `null` thay vì ném lỗi khi không tìm thấy. */
  async findByIdOrNull(id: string) {
    if (!isValidObjectId(id)) return null;
    return this.categories.findById(id).lean();
  }

  async create(dto: CreateCategoryDto) {
    try {
      return await this.categories.create(dto);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async update(id: string, dto: UpdateCategoryDto) {
    try {
      const category = await this.categories.findByIdAndUpdate(id, dto, {
        new: true,
        runValidators: true,
      });
      if (!category) throw new NotFoundException('Không tìm thấy danh mục');
      return category;
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  /** Xoá thẳng; kiểm tra danh mục con/sản phẩm do `CatalogDeletionService` làm trước. */
  async remove(id: string) {
    const category = await this.categories.findByIdAndDelete(id);
    if (!category) throw new NotFoundException('Không tìm thấy danh mục');
    return { deleted: true };
  }

  hasChildren(id: string) {
    return this.categories.exists({ parentId: id }).then(Boolean);
  }

  /** ID của danh mục và toàn bộ danh mục con cháu (cây nhiều cấp, UC08/UC24). */
  async findDescendantIds(id: string) {
    if (!isValidObjectId(id)) return [];
    const all = await this.categories.find({}, { parentId: 1 }).lean();
    const result = [id];
    for (let index = 0; index < result.length; index += 1) {
      for (const category of all) {
        if (category.parentId?.toString() === result[index])
          result.push(category._id.toString());
      }
    }
    return result;
  }

  private handleWriteError(error: unknown): never {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      throw new ConflictException('Slug danh mục đã tồn tại');
    }
    throw error;
  }
}
