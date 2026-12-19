/** Class Tailwind dùng chung cho form/nút trong trang quản trị (phong cách WordPress admin). */

export const adminFieldClassName =
  "h-9 w-full rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]";

export const adminPrimaryButtonClassName =
  "rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white hover:border-[#135e96] hover:bg-[#135e96] disabled:opacity-60";

export const adminSecondaryButtonClassName =
  "rounded-[3px] border border-[#2271b1] bg-white px-3 py-1.5 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]";

export const adminTextareaClassName =
  "min-h-24 w-full rounded-[2px] border border-[#8c8f94] bg-white px-2 py-1.5 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]";

export const adminDangerButtonClassName =
  "rounded-[3px] border border-[#d63638] bg-white px-3 py-1.5 text-[13px] text-[#d63638] hover:bg-[#fcf0f1] disabled:opacity-60";

/** Liên kết thao tác nhỏ dưới tên dòng (row actions kiểu WordPress). */
export const adminRowActionClassName = "cursor-pointer text-[12px] text-[#2271b1] hover:text-[#135e96] hover:underline";

/** Liên kết thao tác xoá (đỏ) cùng cỡ với `adminRowActionClassName`. */
export const adminDeleteLinkClassName = "cursor-pointer text-[12px] text-[#d63638] hover:text-[#a00] hover:underline";

export const adminLabelClassName = "mb-1 block text-[13px] font-semibold text-[#1d2327]";
