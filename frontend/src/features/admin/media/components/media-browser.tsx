"use client";

import { useState, type DragEvent } from "react";
import { Img } from "@/components/ui/img";
import { StatusTabs } from "../../components/status-tabs";
import { adminSecondaryButtonClassName } from "../../components/form-styles";
import type { MediaLibrary } from "../hooks/useMediaLibrary";
import { fileName, MEDIA_FOLDER_TABS, thumbUrl, type MediaFolder } from "../types";
import { MediaUploadButton } from "./media-upload-button";

type Props = { library: MediaLibrary; gridClassName?: string };

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/** Lưới ảnh kiểu Media Library của WordPress: lọc thư mục, tải lên (nút hoặc kéo thả), chọn ảnh, tải thêm. */
export function MediaBrowser({ library, gridClassName = "max-h-[60vh]" }: Props) {
  const [dragging, setDragging] = useState(false);
  const uploading = library.busy === "upload";

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const files = [...event.dataTransfer.files].filter((file) => ACCEPTED.includes(file.type));
    if (files.length) void library.upload(files);
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusTabs
          tabs={MEDIA_FOLDER_TABS.map((tab) => ({
            value: tab.value,
            label: tab.label,
            count: tab.value === library.folder && !library.loading ? library.total : undefined,
          }))}
          value={library.folder}
          onChange={(value) => library.changeFolder(value as MediaFolder)}
        />
        <div className="mb-3 flex items-center gap-2">
          <button type="button" className={adminSecondaryButtonClassName} onClick={library.reload}>
            Làm mới
          </button>
          <MediaUploadButton disabled={uploading} onFiles={(files) => void library.upload(files)}>
            {uploading ? "Đang tải lên…" : "Tải ảnh lên"}
          </MediaUploadButton>
        </div>
      </div>
      {(library.loadError || library.error) && (
        <p className="mb-2 border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2 text-[13px]">
          {library.loadError || library.error}
        </p>
      )}
      <div
        className={`overflow-y-auto border bg-white p-3 ${dragging ? "border-2 border-dashed border-[#2271b1] bg-[#f0f6fc]" : "border-[#dcdcde]"} ${gridClassName}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
      >
        {library.loading && <p className="p-4 text-center text-[13px] text-[#646970]">Đang tải ảnh…</p>}
        {!library.loading && !library.items.length && !library.loadError && (
          <p className="p-6 text-center text-[13px] text-[#646970]">
            Chưa có ảnh nào. Bấm &quot;Tải ảnh lên&quot; hoặc kéo thả ảnh vào đây.
          </p>
        )}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
          {library.items.map((item) => {
            const active = library.selected?.publicId === item.publicId;
            return (
              <li key={item.publicId}>
                <button
                  type="button"
                  title={fileName(item)}
                  aria-pressed={active}
                  className={`relative block aspect-square w-full overflow-hidden bg-[#f0f0f1] outline-none ${
                    active
                      ? "shadow-[0_0_0_3px_#fff,0_0_0_7px_#2271b1]"
                      : "shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)] hover:shadow-[0_0_0_3px_#72aee6]"
                  }`}
                  onClick={() => library.select(active ? null : item)}
                >
                  <Img src={thumbUrl(item.url)} alt={fileName(item)} className="h-full w-full object-cover" />
                  {active && (
                    <span className="absolute right-0 top-0 grid h-6 w-6 place-items-center bg-[#2271b1] text-[12px] text-white">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {library.hasMore && (
          <div className="mt-3 text-center">
            <button
              type="button"
              className={adminSecondaryButtonClassName}
              disabled={library.busy === "more"}
              onClick={() => void library.loadMore()}
            >
              {library.busy === "more" ? "Đang tải…" : "Tải thêm"}
            </button>
          </div>
        )}
      </div>
      <p className="mt-1 text-[12px] text-[#646970]">
        Kéo thả ảnh vào khung để tải lên. JPG, PNG, WebP tối đa 5MB; ảnh mới nằm trong thư mục &quot;Thư viện&quot;.
      </p>
    </div>
  );
}
