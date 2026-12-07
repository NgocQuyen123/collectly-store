import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  UploadApiErrorResponse,
  UploadApiResponse,
} from 'cloudinary';
import { Writable } from 'stream';
import { CloudinaryService } from './cloudinary.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('cloudinary', () => ({
  v2: { config: jest.fn(), uploader: { upload_stream: jest.fn() } },
}));

type UploadCallback = (
  error?: UploadApiErrorResponse,
  result?: UploadApiResponse,
) => void;

/** Cài mock upload_stream: nhận dữ liệu stream rồi gọi callback khi kết thúc. */
function mockUploadStream(
  onFinish: (callback: UploadCallback) => void,
  chunks: Buffer[] = [],
) {
  const uploadStream = cloudinary.uploader
    .upload_stream as unknown as jest.Mock;
  uploadStream.mockImplementation(
    (_options: unknown, callback: UploadCallback) =>
      new Writable({
        write(chunk, _encoding, next) {
          chunks.push(Buffer.from(chunk as Uint8Array));
          next();
        },
        final(next) {
          onFinish(callback);
          next();
        },
      }),
  );
}

describe('CloudinaryService', () => {
  const folder = 'collectly-store/categories';
  const configValues: Record<string, string> = {
    CLOUDINARY_CLOUD_NAME: 'unit-cloud',
    CLOUDINARY_API_KEY: 'unit-key',
    CLOUDINARY_API_SECRET: 'unit-secret',
  };
  let service: CloudinaryService;

  const file = (mimetype = 'image/png', size = 128) =>
    ({
      buffer: Buffer.from('image-buffer'),
      mimetype,
      size,
    }) as Express.Multer.File;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new CloudinaryService({
      get: (key: string) => configValues[key],
    } as unknown as ConfigService);
  });

  it.each([undefined, { mimetype: 'image/png' }])(
    'rejects missing file/buffer before calling Cloudinary',
    async (input) => {
      await expect(
        service.uploadImage(input as Express.Multer.File, folder),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
    },
  );

  it('rejects non-image MIME types', async () => {
    await expect(
      service.uploadImage(file('text/plain'), folder),
    ).rejects.toThrow('Định dạng file không hợp lệ');
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it('rejects files above 5 MB', async () => {
    await expect(
      service.uploadImage(file('image/png', 5 * 1024 * 1024 + 1), folder),
    ).rejects.toThrow('giới hạn tối đa 5MB');
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it('reports missing Cloudinary configuration without exposing values', async () => {
    const unconfigured = new CloudinaryService({
      get: () => undefined,
    } as unknown as ConfigService);
    await expect(unconfigured.uploadImage(file(), folder)).rejects.toThrow(
      'Chưa cấu hình thông tin Cloudinary',
    );
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it.each(['image/jpeg', 'image/png', 'image/webp'])(
    'streams %s from the buffer and returns secure URL/public ID (including 5 MB boundary)',
    async (mime) => {
      const chunks: Buffer[] = [];
      mockUploadStream(
        (callback) =>
          callback(undefined, {
            secure_url:
              'https://res.cloudinary.com/unit-cloud/image/upload/category.png',
            public_id: 'collectly-store/categories/category',
          } as UploadApiResponse),
        chunks,
      );

      await expect(
        service.uploadImage(file(mime, 5 * 1024 * 1024), folder),
      ).resolves.toEqual({
        url: 'https://res.cloudinary.com/unit-cloud/image/upload/category.png',
        publicId: 'collectly-store/categories/category',
      });
      expect(Buffer.concat(chunks)).toEqual(file().buffer);
      expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
        { folder, resource_type: 'image' },
        expect.any(Function),
      );
    },
  );

  it.each([true, false])(
    'reports Cloudinary error or missing result (error=%s)',
    async (hasError) => {
      mockUploadStream((callback) =>
        callback(
          hasError
            ? {
                message: 'Upload failed',
                name: 'Error',
                http_code: 400,
              }
            : undefined,
          undefined,
        ),
      );
      await expect(service.uploadImage(file(), folder)).rejects.toThrow(
        'Upload ảnh lên Cloudinary thất bại',
      );
    },
  );
});
