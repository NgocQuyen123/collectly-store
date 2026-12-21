import { describeRequest } from './activity-labels';

describe('describeRequest', () => {
  it('describes admin actions', () => {
    expect(
      describeRequest(
        'PATCH',
        '/api/admin/orders/507f1f77bcf86cd799439011/confirm',
      ),
    ).toEqual({
      module: 'orders',
      targetId: '507f1f77bcf86cd799439011',
      action: 'Cập nhật Đơn hàng (confirm)',
    });
  });

  it('describes catalog actions without admin prefix', () => {
    expect(
      describeRequest('DELETE', '/api/products/507f1f77bcf86cd799439011')
        .action,
    ).toBe('Xoá Sản phẩm');
  });
});
