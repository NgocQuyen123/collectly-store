"use client";

import { useState } from "react";
import type { Banner } from "@/features/home/types";
import { formatDate } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { useAdminAction } from "../hooks/useAdminAction";
import { useConfirm } from "../hooks/useConfirm";
import { deleteBanner, getAdminBanners } from "./api";
import { BannerFormModal } from "./components/banner-form-modal";

const POSITION_TEXT = { hero: "Banner chính", promo: "Ô khuyến mãi" };

/** Banner trang chủ (UC36). */
export function AdminBanners() {
  const query = useApiQuery("admin-banners", getAdminBanners);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState<Banner | "new" | null>(null);
  const banners = query.data ?? [];

  async function remove(banner: Banner) {
    const ok = await confirm({ title: "Xoá banner", message: `Xoá banner “${banner.title}”?`, confirmLabel: "Xoá", danger: true });
    if (!ok) return;
    void action.run(() => deleteBanner(banner._id), "Đã xoá banner.").then((result) => {
      if (result) query.reload();
    });
  }

  return (
    <div className="w-full">
      {dialog}
      <AdminPageHeader
        title="Banner"
        description="Ảnh trình chiếu và ô khuyến mãi ở trang chủ."
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing("new")}>
            Thêm banner
          </button>
        }
      />
      {query.error && <AdminAlert>{query.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <AdminTable
        loading={query.loading}
        rowCount={banners.length}
        empty="Chưa có banner."
        columns={[{ label: "Ảnh", className: "w-40" }, { label: "Tiêu đề" }, { label: "Vị trí" }, { label: "Thứ tự", className: "text-right" }, { label: "Thời gian" }, { label: "Trạng thái" }]}
      >
        {banners.map((banner) => (
          <tr key={banner._id}>
            <Td>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={banner.image} alt="" className="h-16 w-32 border border-[#dcdcde] object-cover" />
            </Td>
            <Td>
              <button type="button" className="font-semibold text-[#2271b1] hover:underline" onClick={() => setEditing(banner)}>
                {banner.title}
              </button>
              {banner.subtitle && <div className="text-[12px] text-[#646970]">{banner.subtitle}</div>}
              <div className="flex gap-2">
                <button type="button" className={adminRowActionClassName} onClick={() => setEditing(banner)}>
                  Sửa
                </button>
                <span className="text-[#c3c4c7]">|</span>
                <button type="button" className="text-[12px] text-[#b32d2e] hover:underline" disabled={action.busy} onClick={() => void remove(banner)}>
                  Xoá
                </button>
              </div>
            </Td>
            <Td>{POSITION_TEXT[banner.position]}</Td>
            <Td className="text-right">{banner.sortOrder}</Td>
            <Td className="whitespace-nowrap text-[12px]">
              {banner.startsAt ? formatDate(banner.startsAt) : "—"} → {banner.endsAt ? formatDate(banner.endsAt) : "—"}
            </Td>
            <Td>{banner.isActive ? <AdminBadge tone="green">Hiển thị</AdminBadge> : <AdminBadge>Ẩn</AdminBadge>}</Td>
          </tr>
        ))}
      </AdminTable>
      {editing && (
        <BannerFormModal
          banner={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            action.setNotice({ tone: "success", text: message });
            query.reload();
          }}
        />
      )}
    </div>
  );
}
