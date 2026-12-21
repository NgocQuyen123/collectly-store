/** Thuế suất GTGT (%) được phép chọn; `null` = hóa đơn không tách dòng thuế GTGT. */
export const VAT_RATES = [0, 5, 8, 10] as const;

/** Thông tin người bán in trên hóa đơn. */
export type StoreProfile = {
  name: string;
  taxCode: string;
  address: string;
  phone: string;
  email: string;
  bankAccount: string;
  /** Giá bán đã gồm thuế; có thuế suất thì hóa đơn ghi thêm tiền trước thuế + tiền thuế. */
  vatRate: number | null;
};
