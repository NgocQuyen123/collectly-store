import { ConflictException, NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';
import type { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { CategoriesService } from './categories.service';
import { CategoryDocument } from './schemas/category.schema';

// These unit tests exercise write error translation without loading the ESM database adapter.
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/category.schema', () => ({ Category: class Category {} }));

describe('CategoriesService write failures', () => {
  const model = { create: jest.fn(), findByIdAndUpdate: jest.fn() };
  let service: CategoriesService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new CategoriesService(
      model as unknown as Model<CategoryDocument>,
      {} as CloudinaryService,
    );
  });

  it('returns 409 when MongoDB rejects a duplicate slug on create', async () => {
    model.create.mockRejectedValue({ code: 11000, keyPattern: { slug: 1 } });
    await expect(
      service.create({ name: 'Phones', slug: 'phones' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns 409 when an update collides with another slug', async () => {
    model.findByIdAndUpdate.mockRejectedValue({
      code: 11000,
      keyPattern: { slug: 1 },
    });
    await expect(
      service.update('507f1f77bcf86cd799439011', { slug: 'phones' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('preserves 404 when the updated category does not exist', async () => {
    model.findByIdAndUpdate.mockResolvedValue(null);
    await expect(
      service.update('507f1f77bcf86cd799439011', { name: 'Missing' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not report unrelated database failures as duplicate slugs', async () => {
    const error = new Error('Connection unavailable');
    model.create.mockRejectedValue(error);
    await expect(
      service.create({ name: 'Phones', slug: 'phones' }),
    ).rejects.toBe(error);
  });
});
