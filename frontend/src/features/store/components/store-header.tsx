"use client";

import { requestOpenChat } from "@/lib/chat-events";
import { Img } from "@/components/ui/img";

type Props = { title?: string; subheader?: string };

/**
 * Đầu trang Cửa Hàng (và trang danh mục `/cua-hang/<slug>`): dải nền chuyển màu mùa lễ + logo hộp quà động
 * (ảnh sprite chạy từng khung), tiêu đề bên trái, lời chào và nút "Hỏi Chuyên Gia" (mở khung chat) bên phải.
 */
export function StoreHeader({
  title = "Cửa Hàng",
  subheader = "Chọn quà đúng ý người bạn yêu quý dịp lễ này.",
}: Props) {
  return (
    <section className="store-hero">
      <div className="store-holiday" aria-hidden="true">
        <div className="store-holiday-gradient" />
        <div className="store-gift-logo">
          {/* Sprite 150 khung nằm ngang; CSS dịch object-position để chạy hoạt ảnh. */}
          <Img src="/apple-store/holiday-gift-logo-sprite.png" alt="" width={30750} height={205} loading="eager" />
        </div>
      </div>
      <div className="store-intro">
        <h1 className="store-title">{title}</h1>
        <div className="store-aside">
          <p className="store-subheader">{subheader}</p>
          <div className="store-chat">
            <Img src="/apple-store/chat-specialist-icon.png" alt="" width={54} height={54} />
            <div>
              <p className="store-chat-title">Bạn cần trợ giúp mua sắm?</p>
              <button type="button" className="store-chat-link" onClick={requestOpenChat}>
                Hỏi Chuyên Gia
                <span aria-hidden="true"> ↗</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
