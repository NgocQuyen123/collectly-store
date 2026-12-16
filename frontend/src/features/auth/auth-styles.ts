/** Class Tailwind dùng chung cho các form xác thực của trang đăng nhập quản trị (giao diện WordPress). */

export const adminInputClassName =
  "h-9 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[14px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]";

export const adminSubmitClassName = (enabled: boolean) =>
  `flex h-9 w-full items-center justify-center rounded-[3px] border border-[#2271b1] px-3 text-[13px] font-medium text-white transition-colors disabled:cursor-not-allowed ${
    enabled ? "bg-[#2271b1] hover:bg-[#135e96]" : "bg-[#8c8f94]"
  }`;

