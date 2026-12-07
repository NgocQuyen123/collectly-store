import Link from "next/link";

/** Banner đầu trang chủ: lời giới thiệu + hình minh hoạ điện thoại bằng CSS. */
export function HomeHero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">TECH, THOUGHTFULLY CHOSEN</span>
        <h1>
          Thứ tốt nhất
          <br />
          là thứ <em>hợp với bạn.</em>
        </h1>
        <p>
          Collectly mang đến những món đồ công nghệ được chọn lọc kỹ càng, để mỗi ngày của bạn thêm tiện nghi và cảm
          hứng.
        </p>
        <Link className="button button-primary" href="/products">
          Khám phá sản phẩm <span>↗</span>
        </Link>
        <div className="hero-footnote">
          <span className="hero-dot" /> Lựa chọn kỹ. Dùng thật lâu.
        </div>
      </div>
      <div className="hero-art">
        <div className="art-circle circle-back" />
        <div className="art-circle circle-front" />
        <div className="art-phone">
          <span />
          <i />
          <b>collectly</b>
        </div>
        <span className="art-caption caption-top">01 — EVERYDAY OBJECTS</span>
        <span className="art-caption caption-bottom">DESIGNED FOR YOUR DAY</span>
        <span className="art-star">✳</span>
      </div>
      <div className="hero-count">
        <strong>01</strong>
        <span>/ 04</span>
      </div>
    </section>
  );
}
