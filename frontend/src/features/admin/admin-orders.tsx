"use client";

import { useCallback, useEffect, useState } from "react";
import { getAdminOrders, type AdminOrder } from "./api";

const filters = [
  { label: "Tất cả", value: "" },
  { label: "Chờ thanh toán", value: "pending" },
  { label: "Đã thanh toán", value: "paid" },
  { label: "Hết hạn", value: "expired" },
] as const;

const paymentLabels: Record<string, string> = {
  pending: "Chờ thanh toán",
  paid: "Đã thanh toán",
  expired: "Hết hạn",
};

const orderLabels: Record<string, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value || 0);
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("vi-VN");
}

function PaymentBadge({ status }: { status: string }) {
  const color = status === "paid"
    ? "bg-[#edfaef] text-[#008a20]"
    : status === "expired"
      ? "bg-[#fcf0f1] text-[#d63638]"
      : "bg-[#fcf9e8] text-[#996800]";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>{paymentLabels[status] ?? status}</span>;
}

export function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const limit = 20;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminOrders({ search: search || undefined, paymentStatus: paymentStatus || undefined, page, limit });
      setOrders(result.data);
      setTotal(result.total);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được danh sách đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, [search, paymentStatus, page]);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[23px] font-normal text-[#1d2327]">Đơn hàng</h1>
          <p className="mt-1 text-[13px] text-[#646970]">Theo dõi đơn hàng và trạng thái thanh toán.</p>
        </div>
        <button type="button" onClick={() => void loadOrders()} className="rounded border border-[#2271b1] bg-white px-3 py-1.5 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]">
          Làm mới
        </button>
      </div>

      {error && <div role="alert" className="mb-4 border-l-4 border-[#d63638] bg-white px-4 py-3 text-sm text-[#3c434a]">{error}</div>}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Lọc trạng thái thanh toán" className="flex flex-wrap items-center gap-1 text-[13px]">
          {filters.map((filter, index) => (
            <span key={filter.value} className="flex items-center gap-1">
              {index > 0 && <span className="text-[#c3c4c7]">|</span>}
              <button type="button" onClick={() => { setPaymentStatus(filter.value); setPage(1); }} className={paymentStatus === filter.value ? "font-semibold text-[#1d2327]" : "text-[#2271b1] hover:text-[#135e96]"}>
                {filter.label}
              </button>
              {index === 0 && <span className="text-[#646970]">({total})</span>}
            </span>
          ))}
        </nav>
        <label className="flex w-full max-w-sm">
          <span className="sr-only">Tìm mã đơn hoặc khách hàng</span>
          <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tìm mã đơn, tên hoặc số điện thoại…" className="min-w-0 flex-1 rounded-l border border-[#8c8f94] bg-white px-3 py-1.5 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]" />
          <button type="button" onClick={() => { setSearch(searchInput.trim()); setPage(1); }} className="rounded-r border border-l-0 border-[#2271b1] bg-[#f6f7f7] px-3 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]">Tìm</button>
        </label>
      </div>

      <div className="overflow-hidden border border-[#c3c4c7] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] border-collapse text-left text-[13px]">
            <thead className="bg-[#f6f7f7] text-[#2c3338]">
              <tr className="border-b border-[#c3c4c7]">
                <th className="px-4 py-3 font-semibold">Mã đơn / Khách hàng</th>
                <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                <th className="px-4 py-3 font-semibold">Trạng thái đơn</th>
                <th className="px-4 py-3 font-semibold">Thanh toán</th>
                <th className="px-4 py-3 text-right font-semibold">Tổng tiền</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-[#646970]">Đang tải đơn hàng…</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-[#646970]">Chưa có đơn hàng phù hợp.</td></tr>
              ) : orders.map((order, index) => (
                <tr key={order._id} className={`border-b border-[#f0f0f1] hover:bg-[#f6f7f7] ${index % 2 ? "bg-[#fcfcfc]" : ""}`}>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => setSelectedOrder(order)} className="font-semibold text-[#2271b1] hover:text-[#135e96] hover:underline">{order.code || order._id}</button>
                    <div className="mt-1 text-[#646970]">{order.shippingAddress?.receiver || "Khách hàng"}</div>
                    <div className="text-xs text-[#8c8f94]">{order.shippingAddress?.phone || "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-[#50575e]">{formatDate(order.createdAt)}</td>
                  <td className="px-4 py-3 text-[#50575e]">{orderLabels[order.status] ?? order.status}</td>
                  <td className="px-4 py-3"><PaymentBadge status={order.paymentStatus} />{order.manualReview && <div className="mt-1 text-xs font-medium text-[#b26200]">Cần kiểm tra</div>}</td>
                  <td className="px-4 py-3 text-right font-semibold text-[#1d2327]">{formatMoney(order.totalPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c3c4c7] bg-[#f6f7f7] px-4 py-3 text-[13px] text-[#50575e]">
          <span>{total === 0 ? "0 đơn hàng" : `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} trong ${total} đơn hàng`}</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded border border-[#c3c4c7] bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50">‹ Trước</button>
            <span>Trang {page}/{pages}</span>
            <button type="button" disabled={page >= pages || loading} onClick={() => setPage((value) => Math.min(pages, value + 1))} className="rounded border border-[#c3c4c7] bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50">Sau ›</button>
          </div>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrder(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="order-detail-title" className="h-full w-full max-w-xl overflow-y-auto bg-white shadow-xl">
            <header className="sticky top-0 flex items-start justify-between border-b border-[#dcdcde] bg-white px-6 py-5">
              <div><h2 id="order-detail-title" className="text-lg font-semibold">Đơn hàng {selectedOrder.code || selectedOrder._id}</h2><p className="mt-1 text-xs text-[#646970]">Tạo lúc {formatDate(selectedOrder.createdAt)}</p></div>
              <button type="button" aria-label="Đóng chi tiết" onClick={() => setSelectedOrder(null)} className="rounded p-1 text-xl text-[#646970] hover:bg-[#f0f0f1]">×</button>
            </header>
            <div className="space-y-5 p-6 text-sm">
              {selectedOrder.manualReview && <div className="border-l-4 border-[#dba617] bg-[#fcf9e8] p-3 text-[#3c434a]">Đơn cần quản trị viên kiểm tra thủ công. {selectedOrder.manualReviewReason}</div>}
              <div className="grid grid-cols-2 gap-4 rounded border border-[#dcdcde] p-4">
                <div><div className="text-xs text-[#646970]">Thanh toán</div><div className="mt-1"><PaymentBadge status={selectedOrder.paymentStatus} /></div></div>
                <div><div className="text-xs text-[#646970]">Xử lý đơn</div><div className="mt-1 font-medium">{orderLabels[selectedOrder.status] ?? selectedOrder.status}</div></div>
                <div><div className="text-xs text-[#646970]">Phương thức</div><div className="mt-1">{selectedOrder.paymentMethod === "bank" ? "Chuyển khoản" : selectedOrder.paymentMethod}</div></div>
                <div><div className="text-xs text-[#646970]">Nguồn</div><div className="mt-1">{selectedOrder.source || "—"}</div></div>
              </div>
              <div><h3 className="mb-2 font-semibold">Khách hàng & giao hàng</h3><div className="rounded border border-[#dcdcde] p-4 leading-6"><div className="font-medium">{selectedOrder.shippingAddress?.receiver}</div><div>{selectedOrder.shippingAddress?.phone}</div><div>{selectedOrder.shippingAddress?.detail}</div></div></div>
              <div><h3 className="mb-2 font-semibold">Sản phẩm</h3><div className="divide-y divide-[#dcdcde] rounded border border-[#dcdcde]">
                {(selectedOrder.items || []).map((item, index) => <div key={`${item.sku}-${index}`} className="flex justify-between gap-4 p-3"><div><div className="font-medium">{item.name}</div><div className="mt-1 text-xs text-[#646970]">SKU: {item.sku}{item.color ? ` · ${item.color}` : ""}{item.storage ? ` · ${item.storage}` : ""} · SL: {item.quantity}</div></div><div className="whitespace-nowrap text-right">{formatMoney(item.price * item.quantity)}</div></div>)}
                <div className="flex justify-between p-3 font-semibold"><span>Tổng tiền</span><span>{formatMoney(selectedOrder.totalPrice)}</span></div>
              </div></div>
              <div><h3 className="mb-2 font-semibold">Giao dịch</h3><dl className="grid grid-cols-[150px_1fr] gap-y-2 rounded border border-[#dcdcde] p-4 text-[13px]"><dt className="text-[#646970]">Thời điểm thanh toán</dt><dd>{formatDate(selectedOrder.paidAt)}</dd><dt className="text-[#646970]">Tiền đã nhận</dt><dd>{selectedOrder.receivedAmount == null ? "—" : formatMoney(selectedOrder.receivedAmount)}</dd><dt className="text-[#646970]">SePay transaction ID</dt><dd className="break-all">{selectedOrder.sepayTransactionId || "—"}</dd><dt className="text-[#646970]">Mã tham chiếu</dt><dd className="break-all">{selectedOrder.referenceCode || "—"}</dd><dt className="text-[#646970]">Hạn thanh toán</dt><dd>{formatDate(selectedOrder.expiresAt)}</dd></dl></div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
