import { BadRequestException } from '@nestjs/common';

type MessageInput = { content?: string; images?: string[] };

/** Tin phải có chữ hoặc ít nhất một ảnh. */
export function assertMessageContent(input: MessageInput) {
  if (!input.content?.trim() && !input.images?.length)
    throw new BadRequestException('Tin nhắn trống.');
}

/** Đoạn xem trước hiển thị ở danh sách hội thoại. */
export function messagePreview(input: MessageInput) {
  return input.content?.trim().slice(0, 120) || '[Hình ảnh]';
}
