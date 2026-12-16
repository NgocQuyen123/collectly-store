import Link from "next/link";

/** Dải thông báo mỏng đầu trang chủ. */
export function HomeRibbon() {
  return (
    <div className="home-ribbon">
      <p>
        Miễn phí vận chuyển cho đơn hàng đủ điều kiện và thanh toán khi nhận hàng trên toàn quốc.{" "}
        <Link href="/cua-hang">Mua sắm ngay ›</Link>
      </p>
    </div>
  );
}
