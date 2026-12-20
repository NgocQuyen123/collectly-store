"use client";

import { useState } from "react";
import { Img } from "@/components/ui/img";
import { formatDateTime } from "@/lib/format";
import { AdminModal } from "../components/admin-modal";
import { AdminAlert } from "../components/admin-alert";
import { adminPrimaryButtonClassName, adminTextareaClassName } from "../components/form-styles";
import type { AdminReview } from "./api";

export function ReviewDetailModal({ review, busy, error, onClose, onConfirm }: {
  review: AdminReview;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (reply: string) => void;
}) {
  const [reply, setReply] = useState(review.reply?.content ?? "");
  const product = typeof review.productId === "object" ? review.productId?.name : undefined;
  return (
    <AdminModal title="Chi tiết đánh giá" onClose={onClose} wide>
      <p><strong>{review.userName}</strong> · {review.rating}/5 sao · {formatDateTime(review.createdAt)}</p>
      {product && <p>{product}</p>}
      <p className="whitespace-pre-wrap">{review.content || "Khách không viết nhận xét."}</p>
      {!!review.images.length && <div className="flex flex-wrap gap-2">
        {review.images.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer"><Img src={url} alt="Ảnh đánh giá" className="h-24 w-24 object-cover" /></a>)}
      </div>}
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (!busy && reply.trim()) onConfirm(reply.trim()); }}>
        <label className="block">Phản hồi của cửa hàng
          <textarea className={adminTextareaClassName} value={reply} onChange={(event) => setReply(event.target.value)} maxLength={1000} required />
        </label>
        {error && <AdminAlert>{error}</AdminAlert>}
        <button className={adminPrimaryButtonClassName} disabled={busy || !reply.trim()}>Lưu phản hồi</button>
      </form>
    </AdminModal>
  );
}
