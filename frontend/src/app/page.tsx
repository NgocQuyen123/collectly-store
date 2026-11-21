import Link from "next/link";
import { ProductList } from "@/features/products/product-list";

export default function Home() {
  return <main>
    <section className="hero"><div className="hero-copy"><span className="eyebrow">TECH, THOUGHTFULLY CHOSEN</span><h1>Thứ tốt nhất<br />là thứ <em>hợp với bạn.</em></h1><p>Collectly mang đến những món đồ công nghệ được chọn lọc kỹ càng, để mỗi ngày của bạn thêm tiện nghi và cảm hứng.</p><Link className="button button-primary" href="/products">Khám phá sản phẩm <span>↗</span></Link><div className="hero-footnote"><span className="hero-dot" /> Lựa chọn kỹ. Dùng thật lâu.</div></div><div className="hero-art"><div className="art-circle circle-back"/><div className="art-circle circle-front"/><div className="art-phone"><span/><i/><b>collectly</b></div><span className="art-caption caption-top">01 — EVERYDAY OBJECTS</span><span className="art-caption caption-bottom">DESIGNED FOR YOUR DAY</span><span className="art-star">✳</span></div><div className="hero-count"><strong>01</strong><span>/ 04</span></div></section>
    <section className="home-products page-shell"><div className="section-heading"><div><span className="eyebrow">THE COLLECTLY EDIT</span><h2>Được chọn cho bạn</h2></div><Link className="underlined-link" href="/products">Xem tất cả sản phẩm ↗</Link></div><ProductList /></section>
    <section className="manifesto"><span className="eyebrow">OUR POINT OF VIEW</span><p>Ít hơn, nhưng <em>tốt hơn.</em></p><span>Chúng tôi tin rằng công nghệ nên làm cuộc sống dễ dàng, đẹp đẽ và có ý nghĩa hơn.</span></section>
  </main>;
}
