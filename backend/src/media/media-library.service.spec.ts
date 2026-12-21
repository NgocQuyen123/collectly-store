import { BadRequestException } from '@nestjs/common';
import type { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { isDeletablePublicId, mediaSearchExpression } from './media-library';
import { MediaLibraryService } from './media-library.service';

jest.mock('../common/cloudinary/cloudinary.service', () => ({
  CloudinaryService: class CloudinaryService {},
}));

describe('media-library', () => {
  it('lọc theo một thư mục hoặc mọi thư mục trừ ảnh đại diện', () => {
    expect(mediaSearchExpression('products')).toBe(
      'folder="collectly-store/products"',
    );
    expect(mediaSearchExpression()).toBe(
      'folder:collectly-store/* AND -folder="collectly-store/avatars"',
    );
  });

  it('chỉ cho xoá ảnh trong thư mục của thư viện', () => {
    expect(isDeletablePublicId('collectly-store/library/abc')).toBe(true);
    expect(isDeletablePublicId('collectly-store/products/abc')).toBe(true);
    expect(isDeletablePublicId('collectly-store/avatars/abc')).toBe(false);
    expect(isDeletablePublicId('samples/abc')).toBe(false);
    expect(isDeletablePublicId('collectly-store/libraryx/abc')).toBe(false);
  });
});

describe('MediaLibraryService', () => {
  const cloudinary = {
    searchImages: jest.fn(),
    uploadImage: jest.fn(),
    deleteImage: jest.fn(),
  };
  let service: MediaLibraryService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new MediaLibraryService(
      cloudinary as unknown as CloudinaryService,
    );
  });

  it('liệt kê theo thư mục, mặc định 40 ảnh mỗi trang', async () => {
    cloudinary.searchImages.mockResolvedValue({ items: [], total: 0 });
    await service.list({ folder: 'banners', cursor: 'next' });
    expect(cloudinary.searchImages).toHaveBeenCalledWith(
      'folder="collectly-store/banners"',
      40,
      'next',
    );
  });

  it('tải ảnh vào thư mục thư viện', async () => {
    cloudinary.uploadImage.mockResolvedValue({ url: 'u', publicId: 'p' });
    const file = { buffer: Buffer.from('x') } as Express.Multer.File;
    await service.upload('admin', file);
    expect(cloudinary.uploadImage).toHaveBeenCalledWith(
      file,
      'collectly-store/library',
    );
  });

  it('từ chối xoá ảnh ngoài thư viện', async () => {
    await expect(
      service.remove({ publicId: 'collectly-store/avatars/a' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(cloudinary.deleteImage).not.toHaveBeenCalled();
  });

  it('báo lỗi khi Cloudinary không tìm thấy ảnh', async () => {
    cloudinary.deleteImage.mockResolvedValue(false);
    await expect(
      service.remove({ publicId: 'collectly-store/library/a' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
