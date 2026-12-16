/** Nội dung trang thông tin / chính sách. Đổi quy định trong backend thì sửa cả ở đây. */
export type Policy = { slug: string; title: string; sections: { heading: string; items: string[] }[] };

export const POLICIES: Policy[] = [
  {
    slug: "mua-hang",
    title: "Điều khoản mua hàng",
    sections: [
      {
        heading: "Đặt hàng",
        items: [
          "Bạn cần đăng nhập tài khoản để đặt hàng.",
          "Giá đã bao gồm VAT. Giá và tồn kho được tính tại thời điểm đặt hàng.",
        ],
      },
      {
        heading: "Thanh toán",
        items: [
          "Cửa hàng nhận thanh toán khi nhận hàng (COD) và chuyển khoản ngân hàng.",
          "Đơn chuyển khoản được giữ trong 30 phút, quá hạn đơn tự huỷ.",
        ],
      },
      {
        heading: "Huỷ đơn",
        items: [
          "Bạn tự huỷ được đơn khi hàng chưa bàn giao cho đơn vị vận chuyển.",
          "Đơn đã chuyển khoản được hoàn tiền trong 3–5 ngày làm việc.",
        ],
      },
    ],
  },
  {
    slug: "van-chuyen",
    title: "Chính sách vận chuyển",
    sections: [
      {
        heading: "Giao hàng",
        items: [
          "Hàng được giao toàn quốc qua ViettelPost.",
          "Phí vận chuyển hiển thị ở bước đặt hàng và có thể được miễn theo chương trình khuyến mãi.",
          "Theo dõi hành trình tại trang chi tiết đơn hàng.",
        ],
      },
    ],
  },
  {
    slug: "doi-tra",
    title: "Chính sách đổi trả và hoàn tiền",
    sections: [
      {
        heading: "Điều kiện",
        items: [
          "Gửi yêu cầu trong 7 ngày kể từ khi nhận hàng, tại trang chi tiết đơn.",
          "Cửa hàng xét duyệt từng yêu cầu dựa trên lý do, mô tả và ảnh bạn gửi.",
          "Bạn có thể huỷ yêu cầu khi cửa hàng chưa nhận hàng trả về.",
        ],
      },
      {
        heading: "Hoàn tiền",
        items: ["Sau khi cửa hàng nhận hàng trả, tiền được hoàn trong 3–5 ngày làm việc."],
      },
    ],
  },
  {
    slug: "bao-mat",
    title: "Chính sách bảo mật",
    sections: [
      {
        heading: "Thông tin được lưu",
        items: [
          "Họ tên, email, số điện thoại, địa chỉ giao hàng và lịch sử đơn hàng.",
          "Danh sách sản phẩm đã xem gần đây chỉ lưu trên trình duyệt của bạn.",
        ],
      },
      {
        heading: "Mục đích sử dụng",
        items: [
          "Xử lý đơn hàng, giao hàng, hoàn tiền và hỗ trợ khách hàng.",
          "Thông tin người nhận được chuyển cho đơn vị vận chuyển để giao hàng.",
        ],
      },
    ],
  },
];

export const findPolicy = (slug: string) => POLICIES.find((policy) => policy.slug === slug);
