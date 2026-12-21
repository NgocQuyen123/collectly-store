"use client";

import { money } from "@/lib/format";
import { AdminAlert } from "../../components/admin-alert";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { useWaybillForm } from "../hooks/useWaybillForm";
import { WaybillParcel } from "./waybill-parcel";

const PAYERS = [
  { value: 1, label: "Người gửi trả cước" },
  { value: 2, label: "Người nhận trả cước" },
  { value: 3, label: "Người gửi trả, thu COD" },
  { value: 4, label: "Người nhận trả, thu COD" },
];

const numberOrUndefined = (value: string) => (value === "" ? undefined : Number(value));

/** Tạo vận đơn cho một đơn đã xác nhận (UC28): ghi vào hàng đợi file Excel để import lên ViettelPost. */
export function WaybillModal({
  orderId,
  onClose,
  onCreated,
}: {
  orderId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const form = useWaybillForm(orderId, onCreated);
  const { draft, value } = form;
  return (
    <AdminModal
      title="Tạo vận đơn (ghi vào file Excel)"
      wide
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Huỷ
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={!draft || form.saving}
            onClick={() => void form.submit()}
          >
            {form.saving ? "Đang thêm…" : "Tạo vận đơn"}
          </button>
        </>
      }
    >
      <p className="text-[#50575e]">
        Thông tin dưới đây được ghi vào <strong>file Excel vận đơn</strong> (Đơn hàng → Vận đơn chờ xuất) để import lên
        ViettelPost sau. Chưa gọi ViettelPost; mã vận đơn nhập lại sau khi import.
      </p>
      {form.loadError && <AdminAlert>{form.loadError}</AdminAlert>}
      {draft && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="border border-[#dcdcde] p-3">
              <div className="font-semibold">Người gửi</div>
              <div>{draft.sender?.name}</div>
              <div className="text-[#50575e]">{draft.sender?.phone}</div>
              <div className="text-[#50575e]">{draft.sender?.address}</div>
            </div>
            <div className="border border-[#dcdcde] p-3">
              <div className="font-semibold">Người nhận</div>
              <div>
                {draft.receiver.receiver} · {draft.receiver.phone}
              </div>
              <div className="text-[#50575e]">
                {[draft.receiver.detail, draft.receiver.wardName, draft.receiver.provinceName]
                  .filter(Boolean)
                  .join(", ")}
              </div>
            </div>
          </div>
          <div className="text-[#50575e]">
            Giá trị hàng {money.format(draft.productValue)} · Thu hộ (COD){" "}
            <strong>{money.format(draft.codAmount)}</strong>
          </div>
          <WaybillParcel draft={draft} />
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Mã dịch vụ" hint="VD: VCN, VTK, LCOD">
              <input
                className={adminFieldClassName}
                value={value.serviceCode ?? ""}
                onChange={(event) => form.set({ serviceCode: event.target.value.toUpperCase() })}
              />
            </AdminField>
            <AdminField label="Người trả cước">
              <select
                className={adminFieldClassName}
                value={value.payer ?? 1}
                onChange={(event) => form.set({ payer: Number(event.target.value) })}
              >
                {PAYERS.map((payer) => (
                  <option key={payer.value} value={payer.value}>
                    {payer.label}
                  </option>
                ))}
              </select>
            </AdminField>
          </div>
          <details>
            <summary className="cursor-pointer text-[#2271b1]">Điều chỉnh gói hàng (khi đóng gói khác thực tế)</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <AdminField label="Khối lượng (gram)">
                <input
                  className={adminFieldClassName}
                  type="number"
                  min={1}
                  value={value.weight ?? ""}
                  onChange={(event) => form.set({ weight: numberOrUndefined(event.target.value) })}
                />
              </AdminField>
              <AdminField label="Dài (cm)">
                <input
                  className={adminFieldClassName}
                  type="number"
                  min={0}
                  value={value.length ?? ""}
                  onChange={(event) => form.set({ length: numberOrUndefined(event.target.value) })}
                />
              </AdminField>
              <AdminField label="Rộng (cm)">
                <input
                  className={adminFieldClassName}
                  type="number"
                  min={0}
                  value={value.width ?? ""}
                  onChange={(event) => form.set({ width: numberOrUndefined(event.target.value) })}
                />
              </AdminField>
              <AdminField label="Cao (cm)">
                <input
                  className={adminFieldClassName}
                  type="number"
                  min={0}
                  value={value.height ?? ""}
                  onChange={(event) => form.set({ height: numberOrUndefined(event.target.value) })}
                />
              </AdminField>
            </div>
          </details>
          <AdminField label="Ghi chú cho bưu tá">
            <input
              className={adminFieldClassName}
              maxLength={200}
              value={value.note ?? ""}
              onChange={(event) => form.set({ note: event.target.value })}
            />
          </AdminField>
        </>
      )}
      {form.error && <AdminAlert>{form.error}</AdminAlert>}
    </AdminModal>
  );
}
