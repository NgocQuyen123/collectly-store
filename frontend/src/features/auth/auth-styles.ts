/** Class Tailwind dùng chung cho các form xác thực (giao diện khách và giao diện admin). */

export const customerInputClassName =
  "h-[62px] w-full rounded-[14px] border border-[#a1a1a6] px-5 text-base outline-none placeholder:text-[#737378] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20";

export const adminInputClassName =
  "h-9 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[14px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]";

const customerButtonBase =
  "flex h-[54px] w-full items-center justify-center rounded-[14px] px-5 text-base font-semibold text-white transition-colors disabled:cursor-not-allowed";

/** Nút chính giao diện khách; `enabled=false` thì dùng màu nhạt. */
export const customerSubmitClassName = (enabled: boolean) =>
  `${customerButtonBase} ${enabled ? "bg-[#0071e3] hover:bg-[#005bb5]" : "bg-[#9bc9f5]"}`;

export const adminSubmitClassName = (enabled: boolean) =>
  `flex h-9 w-full items-center justify-center rounded-[3px] border border-[#2271b1] px-3 text-[13px] font-medium text-white transition-colors disabled:cursor-not-allowed ${
    enabled ? "bg-[#2271b1] hover:bg-[#135e96]" : "bg-[#8c8f94]"
  }`;

export const authLinkClassName = "font-medium text-blue-600 hover:underline";
