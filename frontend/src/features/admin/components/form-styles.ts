/**
 * Class Tailwind dùng chung cho form/nút trong trang quản trị (phong cách WordPress admin).
 * Mọi nút/liên kết bấm được phải đổi nền hoặc màu khi rê chuột (và hiện con trỏ bàn tay — xem `.admin-root` trong globals.css)
 * để người dùng nhận ra là có thể bấm.
 */

export const adminFieldClassName =
  "h-9 w-full rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none hover:border-[#2271b1] focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]";

export const adminPrimaryButtonClassName =
  "cursor-pointer rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white transition-colors hover:border-[#0a4b78] hover:bg-[#0a4b78] active:bg-[#08395a] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[#2271b1] disabled:hover:bg-[#2271b1]";

export const adminSecondaryButtonClassName =
  "cursor-pointer rounded-[3px] border border-[#2271b1] bg-white px-3 py-1.5 text-[13px] text-[#2271b1] transition-colors hover:border-[#0a4b78] hover:bg-[#dcebf7] hover:text-[#0a4b78] active:bg-[#c5dcf0] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[#2271b1] disabled:hover:bg-white disabled:hover:text-[#2271b1]";

export const adminTextareaClassName =
  "min-h-24 w-full rounded-[2px] border border-[#8c8f94] bg-white px-2 py-1.5 text-[13px] outline-none hover:border-[#2271b1] focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]";

export const adminDangerButtonClassName =
  "cursor-pointer rounded-[3px] border border-[#d63638] bg-white px-3 py-1.5 text-[13px] text-[#d63638] transition-colors hover:border-[#a00] hover:bg-[#f8d7d8] hover:text-[#a00] active:bg-[#f1b8ba] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[#d63638] disabled:hover:bg-white disabled:hover:text-[#d63638]";

/** Liên kết thao tác nhỏ dưới tên dòng (row actions kiểu WordPress): chữ xanh, rê chuột đậm màu + gạch chân. */
export const adminRowActionClassName =
  "cursor-pointer text-[12px] text-[#2271b1] transition-colors hover:text-[#0a4b78] hover:underline";

/** Liên kết thao tác xoá (đỏ) cùng cỡ với `adminRowActionClassName`. */
export const adminDeleteLinkClassName =
  "cursor-pointer text-[12px] text-[#d63638] transition-colors hover:text-[#a00] hover:underline";

export const adminLabelClassName = "mb-1 block text-[13px] font-semibold text-[#1d2327]";
