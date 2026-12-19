import { Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { Types } from 'mongoose';
import { toXlsx } from '../common/export/xlsx';
import { OrderAnalyticsService } from '../orders/order-analytics.service';
import { UsersService } from '../users/users.service';
import { CustomerExportQueryDto } from './dto/customer-export.dto';

const HEADERS = [
  'Tên khách hàng',
  'Email',
  'Số điện thoại',
  'Địa chỉ mặc định',
  'Trạng thái',
  'Email đã xác thực',
  'Ngày đăng ký',
  'Số đơn',
  'Đơn đã thanh toán',
  'Tổng chi tiêu',
  'Mua gần nhất',
];

const dateText = (value?: Date) =>
  value
    ? new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(value)
    : '';

/** Xuất danh sách khách hàng ra Excel kèm số đơn và tổng chi tiêu (chăm sóc khách, gửi ưu đãi). */
@Injectable()
export class CustomerExportService {
  constructor(
    private readonly users: UsersService,
    private readonly analytics: OrderAnalyticsService,
  ) {}

  async export(query: CustomerExportQueryDto) {
    const customers = await this.users.customersForExport(query);
    if (!customers.length)
      throw new NotFoundException('Không có khách hàng nào khớp bộ lọc.');
    const stats = await this.analytics.customerStats(
      customers.map((customer) => new Types.ObjectId(customer._id)),
    );
    const rows = customers.map((customer) => {
      const stat = stats.get(customer._id.toString());
      const address =
        customer.addresses?.find((item) => item.isDefault) ??
        customer.addresses?.[0];
      return [
        customer.name,
        customer.email ?? '',
        customer.phone ?? '',
        address
          ? [address.detail, address.wardName, address.provinceName]
              .filter(Boolean)
              .join(', ')
          : '',
        customer.status === 'locked' ? 'Đang khoá' : 'Hoạt động',
        customer.emailVerified === false ? 'Chưa' : 'Rồi',
        dateText(customer.createdAt),
        stat?.orders ?? 0,
        stat?.paidOrders ?? 0,
        stat?.spent ?? 0,
        dateText(stat?.lastOrderAt),
      ];
    });
    const date = new Date().toISOString().slice(0, 10);
    return new StreamableFile(toXlsx(HEADERS, rows, 'Khach hang'), {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename="khach-hang-${date}.xlsx"`,
    });
  }
}
