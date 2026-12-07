import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { Model } from 'mongoose';
import { Writable } from 'stream';
import { CategoriesService } from './categories.service';
import { CategoryDocument } from './schemas/category.schema';

jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('./schemas/category.schema', () => ({ Category: class Category {} }));
jest.mock('cloudinary', () => ({ v2: { config: jest.fn(), uploader: { upload_stream: jest.fn() } } }));

describe('CategoriesService image uploads', () => {
  let service: CategoriesService;
  const file = (mimetype = 'image/png', size = 128) => ({
    buffer: Buffer.from('image-buffer'), mimetype, size,
  }) as Express.Multer.File;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new CategoriesService({} as Model<CategoryDocument>, {
      get: (key: string) => ({ CLOUDINARY_CLOUD_NAME: 'unit-cloud', CLOUDINARY_API_KEY: 'unit-key', CLOUDINARY_API_SECRET: 'unit-secret' })[key],
    } as ConfigService);
  });

  it.each([undefined, { mimetype: 'image/png' }])('rejects missing file/buffer before calling Cloudinary', async (input) => {
    await expect(service.uploadImage(input as Express.Multer.File)).rejects.toBeInstanceOf(BadRequestException);
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it('rejects non-image MIME types', async () => {
    await expect(service.uploadImage(file('text/plain'))).rejects.toThrow('Định dạng file không hợp lệ');
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it('rejects files above 5 MB', async () => {
    await expect(service.uploadImage(file('image/png', 5 * 1024 * 1024 + 1))).rejects.toThrow('giới hạn tối đa 5MB');
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it('reports missing Cloudinary configuration without exposing values', async () => {
    const previous = process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    try {
      const unconfigured = new CategoriesService({} as Model<CategoryDocument>, { get: () => undefined } as unknown as ConfigService);
      await expect(unconfigured.uploadImage(file())).rejects.toThrow('Chưa cấu hình thông tin Cloudinary');
      expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
    } finally {
      if (previous !== undefined) process.env.CLOUDINARY_CLOUD_NAME = previous;
    }
  });

  it.each(['image/jpeg', 'image/png', 'image/webp'])('streams %s from the buffer and returns secure URL/public ID (including 5 MB boundary)', async (mime) => {
    const chunks: Buffer[] = [];
    jest.mocked(cloudinary.uploader.upload_stream).mockImplementation((_options, callback) => {
      return new Writable({
        write(chunk, _encoding, next) { chunks.push(Buffer.from(chunk)); next(); },
        final(next) {
          callback!(undefined, { secure_url: 'https://res.cloudinary.com/unit-cloud/image/upload/category.png', public_id: 'collectly-store/categories/category' } as UploadApiResponse);
          next();
        },
      }) as ReturnType<typeof cloudinary.uploader.upload_stream>;
    });
    await expect(service.uploadImage(file(mime, 5 * 1024 * 1024))).resolves.toEqual({
      url: 'https://res.cloudinary.com/unit-cloud/image/upload/category.png', publicId: 'collectly-store/categories/category',
    });
    expect(Buffer.concat(chunks)).toEqual(file().buffer);
    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith({ folder: 'collectly-store/categories', resource_type: 'image' }, expect.any(Function));
  });

  it.each([true, false])('reports Cloudinary error or missing result (error=%s)', async (hasError) => {
    jest.mocked(cloudinary.uploader.upload_stream).mockImplementation((_options, callback) => new Writable({
      write(_chunk, _encoding, next) { next(); },
      final(next) { callback!(hasError ? { message: 'Upload failed', name: 'Error', http_code: 400 } : undefined, undefined); next(); },
    }) as ReturnType<typeof cloudinary.uploader.upload_stream>);
    await expect(service.uploadImage(file())).rejects.toThrow('Upload ảnh lên Cloudinary thất bại');
  });
});
