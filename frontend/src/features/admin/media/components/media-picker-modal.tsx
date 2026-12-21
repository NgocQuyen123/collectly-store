"use client";

import { AdminModal } from "../../components/admin-modal";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { useMediaLibrary } from "../hooks/useMediaLibrary";
import { MediaBrowser } from "./media-browser";
import { MediaDetails } from "./media-details";

type Props = { title?: string; onSelect: (url: string) => void; onClose: () => void };

/** Hộp "Chọn ảnh" kiểu WordPress: chọn ảnh có sẵn trên Cloudinary hoặc tải ảnh mới rồi chọn. */
export function MediaPickerModal({ title = "Chọn ảnh từ thư viện", onSelect, onClose }: Props) {
  const library = useMediaLibrary();
  const selected = library.selected;

  return (
    <AdminModal
      wide="xl"
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Huỷ
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={!selected || library.busy === "upload"}
            onClick={() => selected && onSelect(selected.url)}
          >
            Chọn ảnh này
          </button>
        </>
      }
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
        <MediaBrowser library={library} gridClassName="h-[55vh]" />
        {selected ? (
          <MediaDetails item={selected} canDelete={false} deleting={false} onDelete={() => undefined} />
        ) : (
          <p className="border border-dashed border-[#c3c4c7] p-4 text-[12px] text-[#646970]">
            Bấm vào một ảnh để chọn, hoặc tải ảnh mới lên — ảnh vừa tải được chọn sẵn.
          </p>
        )}
      </div>
    </AdminModal>
  );
}
