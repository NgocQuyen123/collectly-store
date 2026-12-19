"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ErrorMessage, InfoMessage, LoadingMessage } from "@/components/feedback";
import { RefundAccountFields } from "@/components/refund-account-fields";
import { Img } from "@/components/ui/img";
import { formatDateTime, money } from "@/lib/format";
import { useReturnForm } from "./hooks/useReturnForm";
import { RETURN_REASONS, RETURN_TYPE_LABELS, type ReturnType } from "./types";

/** Gửi yêu cầu đổi / trả hàng (UC19). */
export function ReturnRequestPage() {
  const orderId = useSearchParams().get("orderId") ?? "";
  const form = useReturnForm(orderId);
  const { order } = form;

  if (!orderId) return <ErrorMessage>Thiếu mã đơn hàng. Hãy mở yêu cầu từ trang chi tiết đơn.</ErrorMessage>;
  if (form.loadError) return <ErrorMessage>{form.loadError}</ErrorMessage>;
  if (!order) return <LoadingMessage />;
  if (!order.canReturn)
    return (
      <div className="stack">
        <h1>Yêu cầu đổi / trả</h1>
        <InfoMessage>Đơn hiện không thể gửi yêu cầu mới. Bạn có thể kiểm tra yêu cầu đã gửi trong mục Đổi / trả hàng.</InfoMessage>
        <Link className="text-link" href={`/tai-khoan/don-hang/${order._id}`}>
          ‹ Quay lại đơn hàng
        </Link>
      </div>
    );

  return (
    <div className="stack">
      <Link className="text-link small" href={`/tai-khoan/don-hang/${order._id}`}>
        ‹ Đơn #{order.code}
      </Link>
      <h1>Yêu cầu đổi / trả</h1>
      {order.returnDeadline && <InfoMessage>Hạn gửi yêu cầu: {formatDateTime(order.returnDeadline)}.</InfoMessage>}

      <div className="segmented" role="radiogroup" aria-label="Hình thức">
        {(Object.keys(RETURN_TYPE_LABELS) as ReturnType[]).map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={form.type === type}
            className={form.type === type ? "active" : ""}
            onClick={() => form.setType(type)}
          >
            {RETURN_TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      <section className="card card-padded">
        <h2 className="card-title">Chọn sản phẩm</h2>
        {order.items.map((item) => (
          <div key={item.sku} className="order-line">
            {item.image ? <Img className="order-thumb" src={item.image} alt="" /> : <span className="order-thumb" />}
            <div style={{ flex: 1 }}>
              <strong>{item.name}</strong>
              <div className="small muted">
                {[item.color, item.storage].filter(Boolean).join(" · ")} · {money.format(item.price)}
              </div>
            </div>
            <select
              className="select"
              style={{ width: "auto" }}
              aria-label={`Số lượng đổi/trả ${item.name}`}
              value={form.quantities[item.sku] ?? 0}
              onChange={(event) => form.setQuantity(item.sku, Number(event.target.value))}
            >
              {Array.from({ length: item.quantity + 1 }, (_, value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        ))}
      </section>

      <label className="field">
        <span className="field-label">Lý do</span>
        <select className="select" value={form.reason} onChange={(event) => form.setReason(event.target.value)}>
          <option value="">Chọn lý do</option>
          {RETURN_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {reason}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">Mô tả chi tiết (bắt buộc với “Lý do khác”)</span>
        <textarea
          className="textarea"
          maxLength={1000}
          value={form.description}
          onChange={(event) => form.setDescription(event.target.value)}
        />
      </label>
      <label className="field">
        <span className="field-label">Một ảnh tình trạng sản phẩm (JPEG, PNG, WebP · tối đa 5 MB)</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={form.saving} onChange={(event) => form.setEvidence("image", event.target.files?.[0])} />
      </label>
      <label className="field">
        <span className="field-label">Một video tình trạng sản phẩm (MP4, WebM, MOV · tối đa 20 MB)</span>
        <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={form.saving} onChange={(event) => form.setEvidence("video", event.target.files?.[0])} />
      </label>
      <section className="card card-padded stack">
        <h2 className="card-title">Tài khoản nhận tiền hoàn</h2>
        <RefundAccountFields value={form.account} onChange={form.setAccount} />
      </section>
      {form.error && <ErrorMessage>{form.error}</ErrorMessage>}
      <div>
        <button
          type="button"
          className="button button-primary"
          disabled={form.saving}
          onClick={() => void form.submit()}
        >
          {form.saving ? "Đang gửi…" : "Gửi yêu cầu"}
        </button>
      </div>
    </div>
  );
}
