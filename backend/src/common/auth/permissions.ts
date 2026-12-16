import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { PermissionsGuard } from './permissions.guard';

/** Nhóm chức năng có thể cấp cho nhân viên (UC39). Admin luôn có toàn quyền. */
export const STAFF_PERMISSIONS = [
  'products',
  'inventory',
  'orders',
  'payments',
  'returns',
  'customers',
  'marketing',
  'reviews',
  'chat',
  'reports',
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

export const PERMISSION_KEY = 'collectly:permission';

/**
 * Route dành cho admin hoặc nhân viên được cấp `permission`.
 * Không truyền permission = chỉ admin; `'any'` = mọi nhân viên đang hoạt động.
 */
export const StaffAccess = (permission?: StaffPermission | 'any') =>
  applyDecorators(
    SetMetadata(PERMISSION_KEY, permission ?? null),
    UseGuards(JwtAuthGuard, PermissionsGuard),
  );
