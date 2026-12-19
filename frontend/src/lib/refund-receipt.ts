import { formatDateTime, money } from "./format";

type ReceiptData = {
  _id: string;
  orderCode?: string;
  amount: number;
  reason: string;
  status: "pending" | "completed";
  transactionRef?: string;
  processedAt?: string;
  processedBy?: string;
  bankAccount?: { bankName?: string; accountNumber?: string; accountName?: string };
};

export function downloadRefundReceipt(refund: ReceiptData) {
  if (refund.status !== "completed") return;
  const fields = [
    ["Mã chứng từ", refund._id],
    ["Đơn hàng", refund.orderCode],
    ["Số tiền đã hoàn", money.format(refund.amount)],
    ["Lý do", refund.reason],
    ["Ngày giao dịch", formatDateTime(refund.processedAt)],
    ["Mã giao dịch", refund.transactionRef],
    ["Ngân hàng", refund.bankAccount?.bankName],
    ["Chủ tài khoản", refund.bankAccount?.accountName],
    ["Số tài khoản", refund.bankAccount?.accountNumber ? `•••• ${refund.bankAccount.accountNumber.slice(-4)}` : undefined],
    ["Người xác nhận", refund.processedBy],
  ];
  const sheet = document.implementation.createHTMLDocument("Chứng từ hoàn tiền");
  sheet.documentElement.lang = "vi";
  const charset = sheet.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  sheet.head.prepend(charset);
  const heading = sheet.createElement("h1");
  heading.textContent = "Collectly Store · Chứng từ hoàn tiền";
  sheet.body.append(heading);
  const table = sheet.createElement("table");
  for (const [label, value] of fields) {
    const row = table.insertRow();
    row.insertCell().textContent = label ?? "";
    row.insertCell().textContent = value || "—";
  }
  sheet.body.append(table);
  const style = sheet.createElement("style");
  style.textContent = "body{font:16px system-ui;max-width:720px;margin:48px auto;padding:20px}table{border-collapse:collapse;width:100%}td{padding:12px;border-bottom:1px solid #ddd}td:first-child{font-weight:600}";
  sheet.head.append(style);
  const url = URL.createObjectURL(new Blob([`<!doctype html>${sheet.documentElement.outerHTML}`], { type: "text/html;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `chung-tu-hoan-tien-${refund._id}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
