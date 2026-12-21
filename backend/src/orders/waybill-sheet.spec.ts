import {
  WAYBILL_SHEET_HEADERS,
  waybillProductName,
  waybillSheetRow,
  type WaybillSheetOrder,
} from './waybill-sheet';

const order: WaybillSheetOrder = {
  code: 'DH001',
  shippingAddress: {
    receiver: 'Tong Pham',
    phone: '0382792148',
    detail: '12 Nguyễn Huệ',
    wardName: 'Xã Tam Đồng',
    provinceName: 'Tỉnh Nghệ An',
  },
  items: [
    { name: 'iPhone 15 Plus', quantity: 1 },
    { name: 'Ốp lưng', quantity: 2 },
  ],
  subtotal: 20_000_000,
  totalPrice: 20_030_000,
  paymentMethod: 'bank',
  codAmount: 0,
  shipment: {
    weight: 201,
    length: 22,
    width: 12,
    height: 8,
    serviceCode: 'VCN',
    payer: 1,
    note: 'Cho xem hàng',
  },
};

describe('waybillSheetRow', () => {
  it('có đủ số cột như dòng tiêu đề', () => {
    expect(waybillSheetRow(order, 0)).toHaveLength(
      WAYBILL_SHEET_HEADERS.length,
    );
  });

  it('ghi đúng người nhận, hàng hóa, gói hàng, tiền', () => {
    const row = waybillSheetRow(order, 2);
    expect(row[0]).toBe(3);
    expect(row.slice(1, 9)).toEqual([
      'DH001',
      'Tong Pham',
      '0382792148',
      '12 Nguyễn Huệ',
      'Xã Tam Đồng',
      'Tỉnh Nghệ An',
      'iPhone 15 Plus x1, Ốp lưng x2',
      3,
    ]);
    expect(row.slice(9)).toEqual([
      201,
      22,
      12,
      8,
      20_000_000,
      0,
      'VCN',
      'Người gửi trả cước',
      'Cho xem hàng',
    ]);
  });

  it('đơn COD chưa ghi codAmount thì thu hộ bằng tổng đơn', () => {
    const row = waybillSheetRow(
      { ...order, paymentMethod: 'cod', codAmount: undefined },
      0,
    );
    expect(row[14]).toBe(20_030_000);
  });

  it('cắt tên hàng quá dài ở 250 ký tự', () => {
    const name = waybillProductName([{ name: 'A'.repeat(400), quantity: 1 }]);
    expect(name).toHaveLength(250);
  });
});
