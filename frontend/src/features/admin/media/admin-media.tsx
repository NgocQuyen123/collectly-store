"use client";

import { AdminPageHeader } from "../components/admin-page-header";
import { useConfirm } from "../hooks/useConfirm";
import { useAdminAccess } from "../shell/hooks/useAdminAccess";
import { MediaBrowser } from "./components/media-browser";
import { MediaDetails } from "./components/media-details";
import { useMediaLibrary } from "./hooks/useMediaLibrary";
import type { MediaItem } from "./types";

/** Thư viện ảnh (/admin/media): mọi ảnh của website trên Cloudinary, tải lên, xem chi tiết, xoá. */
export function AdminMedia() {
  const library = useMediaLibrary();
  const { isAdmin } = useAdminAccess();
  const { confirm, dialog } = useConfirm();

  async function remove(item: MediaItem) {
    const ok = await confirm({
      title: "Xoá ảnh vĩnh viễn",
      message: "Xoá vĩnh viễn ảnh này khỏi Cloudinary? Sản phẩm, danh mục, banner… đang dùng ảnh này sẽ bị mất ảnh.",
      confirmLabel: "Xoá ảnh",
      danger: true,
    });
    if (ok) await library.remove(item);
  }

  return (
    <div className="w-full">
      {dialog}
      <AdminPageHeader
        title="Thư viện ảnh"
        description="Toàn bộ ảnh của website trên Cloudinary. Tải ảnh lên ở đây rồi chọn lại khi soạn sản phẩm, kệ cửa hàng, banner…"
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <MediaBrowser library={library} gridClassName="min-h-[50vh] max-h-[75vh]" />
        {library.selected ? (
          <MediaDetails
            item={library.selected}
            canDelete={isAdmin}
            deleting={library.busy === "delete"}
            onDelete={(item) => void remove(item)}
          />
        ) : (
          <p className="h-fit border border-dashed border-[#c3c4c7] p-4 text-[12px] text-[#646970]">
            Bấm vào một ảnh để xem chi tiết, sao chép URL{isAdmin ? " hoặc xoá" : ""}.
          </p>
        )}
      </div>
    </div>
  );
}
