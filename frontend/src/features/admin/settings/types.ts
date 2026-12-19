/** Cài đặt vận hành chung (chỉ admin sửa). */
export type StoreSettings = {
  /** Biến thể có tồn ≤ ngưỡng này bị coi là sắp hết hàng. */
  lowStockThreshold: number;
  /** Gửi thông báo cho nhân viên kho khi một biến thể vừa chạm ngưỡng sắp hết. */
  lowStockAlert: boolean;
  /** Đơn chuyển khoản chưa trả sau số phút này thì tự huỷ, trả hàng về kho. */
  orderExpireMinutes: number;
  /** Nhân viên / admin đăng nhập phải nhập mã gửi qua email. */
  staffTwoFactor: boolean;
};
