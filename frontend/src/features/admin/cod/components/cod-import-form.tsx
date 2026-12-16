"use client";

import { useState } from "react";
import {
  adminFieldClassName,
  adminLabelClassName,
  adminPrimaryButtonClassName,
  adminTextareaClassName,
} from "../../components/form-styles";
import { parseCodRows } from "../cod-rows";
import type { CodRow } from "../types";

/** Dán bảng kê tiền thu hộ ViettelPost đã chuyển. */
export function CodImportForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (rows: CodRow[], reference: string) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [reference, setReference] = useState("");
  const { rows, invalid } = parseCodRows(text);

  return (
    <form
      className="mb-4 space-y-2 border border-[#c3c4c7] bg-white p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit(rows, reference.trim()).then((saved) => {
          if (saved) setText("");
        });
      }}
    >
      <label className="block">
        <span className={adminLabelClassName}>Bảng kê ViettelPost — mỗi dòng: mã vận đơn (hoặc mã đơn), số tiền</span>
        <textarea
          className={adminTextareaClassName}
          placeholder={"1234567890\t1.250.000"}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {invalid.length > 0 && (
        <p className="text-[12px] text-[#d63638]">
          Không đọc được {invalid.length} dòng: {invalid.slice(0, 3).join(" | ")}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          className={`${adminFieldClassName} w-64`}
          placeholder="Mã bảng kê / mã giao dịch"
          maxLength={100}
          value={reference}
          onChange={(event) => setReference(event.target.value)}
        />
        <button
          type="submit"
          className={adminPrimaryButtonClassName}
          disabled={busy || !rows.length || rows.length > 500}
        >
          Đối soát {rows.length} dòng
        </button>
        {rows.length > 500 && <span className="text-[12px] text-[#d63638]">Tối đa 500 dòng mỗi lần.</span>}
      </div>
    </form>
  );
}
