"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { uploadBannerImage } from "../api";
import { LibraryPickButton } from "../../media/components/library-pick-button";

type Props = { label: string; hint: string; value?: string; onChange: (url: string) => void };

/** Ô ảnh banner: xem trước + tải lên Cloudinary. */
export function BannerImageField({ label, hint, value, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      onChange((await uploadBannerImage(file)).url);
    } catch (cause) {
      setError(errorText(cause, "Không thể tải ảnh."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="mb-1 block text-[13px] font-semibold">{label}</span>
      <div className="flex items-start gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-20 w-36 border border-[#dcdcde] object-cover" />
        ) : (
          <span className="grid h-20 w-36 place-items-center border border-dashed border-[#c3c4c7] text-[11px] text-[#646970]">
            Chưa có ảnh
          </span>
        )}
        <div className="space-y-1 text-[12px]">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            className="file:mr-2 file:cursor-pointer file:rounded-[2px] file:border file:border-solid file:border-[#2271b1] file:bg-white file:px-2.5 file:py-1 file:text-[12px] file:font-medium file:text-[#2271b1] hover:file:bg-[#f0f6fc]"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
              event.target.value = "";
            }}
          />
          <LibraryPickButton onSelect={onChange} />
          <p className="text-[#646970]">{busy ? "Đang tải lên…" : hint}</p>
          {value && (
            <button type="button" className="text-[#b32d2e] hover:underline" onClick={() => onChange("")}>
              Gỡ ảnh
            </button>
          )}
          {error && <p className="text-[#d63638]">{error}</p>}
        </div>
      </div>
    </div>
  );
}
