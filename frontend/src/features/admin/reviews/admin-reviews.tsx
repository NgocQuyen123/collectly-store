"use client";

import { useState } from "react";
import Link from "next/link";
import { getCategories } from "@/features/categories/api";
import { formatDateTime } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminFieldClassName, adminRowActionClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { ReviewDetailModal } from "./review-detail-modal";
import { StatusTabs } from "../components/status-tabs";
import { useAdminAction } from "../hooks/useAdminAction";
import { useAdminList } from "../hooks/useAdminList";
import { getAdminReviews, replyReview, setReviewHidden, type AdminReview } from "./api";

const stars = (rating: number) => "★".repeat(rating) + "☆".repeat(5 - rating);

/** Kiểm duyệt đánh giá (UC37): ẩn/hiện, phản hồi. */
export function AdminReviews() {
  const list = useAdminList("reviews", { status: "", rating: "", replied: "", categoryId: "" }, getAdminReviews);
  const categories = useApiQuery("review-categories", getCategories);
  const action = useAdminAction();
  const [replying, setReplying] = useState<AdminReview | null>(null);
  const page = list.data;
  const categoryNames = new Map(categories.data?.map((category) => [category._id, category.name]));

  const runAndReload = (task: () => Promise<unknown>, success: string) =>
    action.run(task, success).then((result) => {
      if (result !== undefined) list.reload();
      return result;
    });

  return (
    <div className="w-full">
      <AdminPageHeader title="Đánh giá" description="Ẩn đánh giá vi phạm và phản hồi khách hàng. Đánh giá bị ẩn không tính vào điểm trung bình." />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {categories.error && <AdminAlert>{categories.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "", label: "Tất cả" },
          { value: "visible", label: "Đang hiển thị" },
          { value: "hidden", label: "Đã ẩn" },
        ]}
        value={list.filters.status}
        onChange={(status) => list.setFilter({ status })}
      />
      <AdminToolbar
        filters={
          <>
            <select className={`${adminFieldClassName} w-auto`} aria-label="Danh mục sản phẩm" value={list.filters.categoryId} onChange={(event) => list.setFilter({ categoryId: event.target.value })}>
              <option value="">Mọi danh mục</option>
              {categories.data?.map((category) => (
                <option key={category._id} value={category._id}>
                  {[categoryNames.get(category.parentId ?? ""), category.name].filter(Boolean).join(" / ")}
                </option>
              ))}
            </select>
            <select className={`${adminFieldClassName} w-auto`} aria-label="Số sao" value={list.filters.rating} onChange={(event) => list.setFilter({ rating: event.target.value })}>
              <option value="">Mọi số sao</option>
              {[5, 4, 3, 2, 1].map((rating) => (
                <option key={rating} value={rating}>
                  {rating} sao
                </option>
              ))}
            </select>
            <select className={`${adminFieldClassName} w-auto`} aria-label="Phản hồi" value={list.filters.replied} onChange={(event) => list.setFilter({ replied: event.target.value })}>
              <option value="">Mọi trạng thái phản hồi</option>
              <option value="false">Chưa phản hồi</option>
              <option value="true">Đã phản hồi</option>
            </select>
          </>
        }
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Không có đánh giá."
        minWidth={960}
        columns={[{ label: "Khách hàng" }, { label: "Đánh giá" }, { label: "Sản phẩm" }, { label: "Trạng thái" }, { label: "Ngày" }]}
        footer={<Pagination page={list.page} pageSize={page?.limit ?? 20} total={page?.total ?? 0} unit="đánh giá" onPageChange={list.setPage} />}
      >
        {page?.data.map((review) => {
          const product = typeof review.productId === "object" ? review.productId : null;
          return (
            <tr key={review._id}>
              <Td>
                <strong>{review.userName}</strong>
                <div className="flex gap-2">
                  <button type="button" className={adminRowActionClassName} onClick={() => setReplying(review)}>
                    Chi tiết và phản hồi
                  </button>
                  <span className="text-[#c3c4c7]">|</span>
                  <button
                    type="button"
                    className={review.status === "visible" ? "text-[12px] text-[#b32d2e] hover:underline" : adminRowActionClassName}
                    disabled={action.busy}
                    onClick={() =>
                      void runAndReload(
                        () => setReviewHidden(review._id, review.status === "visible"),
                        review.status === "visible" ? "Đã ẩn đánh giá." : "Đã hiển thị lại đánh giá.",
                      )
                    }
                  >
                    {review.status === "visible" ? "Ẩn" : "Hiện"}
                  </button>
                </div>
              </Td>
              <Td className="max-w-[420px]">
                <span className="text-[#dba617]" aria-label={`${review.rating} sao`}>
                  {stars(review.rating)}
                </span>
                {review.content && <button type="button" className="mt-1 block text-left hover:underline" onClick={() => setReplying(review)}>{review.content}</button>}
                {review.images.length > 0 && (
                  <div className="mt-2 flex gap-1">
                    {review.images.map((url) => (
                      <a key={url} href={url} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="" className="h-12 w-12 border border-[#dcdcde] object-cover" />
                      </a>
                    ))}
                  </div>
                )}
                {review.reply && (
                  <div className="mt-2 border-l-2 border-[#2271b1] bg-[#f6f7f7] px-2 py-1 text-[12px]">
                    <strong>Cửa hàng:</strong> {review.reply.content}
                  </div>
                )}
              </Td>
              <Td>
                {product ? (
                  <Link href={`/san-pham/${product._id}`} target="_blank" className="text-[#2271b1] hover:underline">
                    {product.name}
                  </Link>
                ) : (
                  "—"
                )}
              </Td>
              <Td>{review.status === "visible" ? <AdminBadge tone="green">Hiển thị</AdminBadge> : <AdminBadge>Đã ẩn</AdminBadge>}</Td>
              <Td className="whitespace-nowrap">{formatDateTime(review.createdAt)}</Td>
            </tr>
          );
        })}
      </AdminTable>
      {replying && (
        <ReviewDetailModal
          review={replying}
          busy={action.busy}
          error={action.notice?.tone === "error" ? action.notice.text : undefined}
          onClose={() => setReplying(null)}
          onConfirm={(content) =>
            void runAndReload(() => replyReview(replying._id, content), "Đã gửi phản hồi.").then((result) => {
              if (result !== undefined) setReplying(null);
            })
          }
        />
      )}
    </div>
  );
}
