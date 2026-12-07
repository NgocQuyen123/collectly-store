import { validate } from 'class-validator';
import { CreateCategoryDto } from './create-category.dto';
import { UpdateCategoryDto } from './update-category.dto';

describe.each([CreateCategoryDto, UpdateCategoryDto])(
  '%s image validation',
  (Dto) => {
    it.each([
      undefined,
      '',
      'https://res.cloudinary.com/demo/image/upload/v1/categories/phone.png',
    ])('accepts %s', async (image) => {
      const dto = Object.assign(new Dto(), {
        name: 'Phones',
        slug: 'phones',
        image,
      });
      expect(await validate(dto)).toHaveLength(0);
    });

    it.each([
      'data:image/png;base64,AAAA',
      '/uploads/phone.png',
      'https://example.com/phone.png',
      'https://res.cloudinary.com.evil.test/demo/image/upload/phone.png',
      'http://res.cloudinary.com/demo/image/upload/phone.png',
      null,
      123,
    ])('rejects %s', async (image) => {
      const dto = Object.assign(new Dto(), {
        name: 'Phones',
        slug: 'phones',
        image,
      });
      expect(
        (await validate(dto)).some((error) => error.property === 'image'),
      ).toBe(true);
    });
  },
);
