"use client";

import { ErrorMessage } from "@/components/feedback";
import { ImagePicker } from "@/components/ui/image-picker";
import { Modal } from "@/components/ui/modal";
import { StarInput } from "@/components/ui/stars";
import { uploadImage } from "@/lib/api";
import { useReviewForm } from "../hooks/useReviewForm";
import type { Review } from "../types";

type Props = { productId: string; existing: Review | null; onClose: () => void; onSaved: () => void };

const RATING_TEXT = ["", "Rất tệ", "Chưa tốt", "Bình thường", "Tốt", "Tuyệt vời"];

export function ReviewFormModal({ productId, existing, onClose, onSaved }: Props) {
  const form = useReviewForm(productId, existing, onSaved);
  return (
    <Modal
      title={existing ? "Sửa đánh giá" : "Viết đánh giá"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button-secondary" onClick={onClose}>
            Huỷ
          </button>
          <button type="button" className="button button-primary" disabled={form.saving} onClick={() => void form.submit()}>
            {form.saving ? "Đang gửi…" : "Gửi đánh giá"}
          </button>
        </>
      }
    >
      <div className="stack">
        <div className="row">
          <StarInput value={form.rating} onChange={form.setRating} />
          <span className="muted">{RATING_TEXT[form.rating]}</span>
        </div>
        <label className="field">
          <span className="field-label">Nhận xét</span>
          <textarea
            className="textarea"
            maxLength={2000}
            placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm…"
            value={form.content}
            onChange={(event) => form.setContent(event.target.value)}
          />
          <span className="field-hint">{form.content.length}/2000</span>
        </label>
        <div className="field">
          <span className="field-label">Hình ảnh (tối đa 5)</span>
          <ImagePicker images={form.images} onChange={form.setImages} upload={uploadImage} max={5} />
        </div>
        {form.error && <ErrorMessage>{form.error}</ErrorMessage>}
      </div>
    </Modal>
  );
}
