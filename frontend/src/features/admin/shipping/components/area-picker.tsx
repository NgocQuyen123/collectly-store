"use client";

import { useState } from "react";
import { getProvinces, getWards } from "@/features/locations/api";
import { useApiQuery } from "@/lib/use-api-query";
import { adminFieldClassName } from "../../components/form-styles";
import type { RuleArea } from "../types";

/** Chọn tỉnh áp dụng; mỗi tỉnh để "toàn tỉnh" hoặc thu hẹp theo phường/xã. */
export function AreaPicker({ areas, onChange }: { areas: RuleArea[]; onChange: (areas: RuleArea[]) => void }) {
  const provinces = useApiQuery("rule-provinces", () => getProvinces());
  const [expanded, setExpanded] = useState<number | null>(null);
  const available = (provinces.data ?? []).filter((province) => !areas.some((area) => area.provinceId === province.provinceId));

  return (
    <div className="space-y-2">
      <select
        className={adminFieldClassName}
        value=""
        onChange={(event) => {
          const province = provinces.data?.find((item) => String(item.provinceId) === event.target.value);
          if (province) onChange([...areas, { provinceId: province.provinceId, provinceName: province.provinceName, wardIds: [], wardNames: [] }]);
        }}
      >
        <option value="">{provinces.loading ? "Đang tải tỉnh/thành…" : "+ Thêm tỉnh / thành phố"}</option>
        {available.map((province) => (
          <option key={province.provinceId} value={province.provinceId}>
            {province.provinceName}
          </option>
        ))}
      </select>
      {provinces.error && <p className="text-[12px] text-[#d63638]">{provinces.error}</p>}
      <ul className="divide-y divide-[#f0f0f1] border border-[#dcdcde]">
        {areas.length === 0 && <li className="p-3 text-[#646970]">Chưa chọn khu vực.</li>}
        {areas.map((area) => (
          <li key={area.provinceId} className="p-3">
            <div className="flex items-center justify-between gap-2">
              <span>
                <strong>{area.provinceName}</strong>{" "}
                <span className="text-[#646970]">{area.wardIds.length ? `· ${area.wardIds.length} phường/xã` : "· toàn tỉnh"}</span>
              </span>
              <span className="flex gap-3 text-[12px]">
                <button type="button" className="text-[#2271b1] hover:underline" onClick={() => setExpanded(expanded === area.provinceId ? null : area.provinceId)}>
                  {expanded === area.provinceId ? "Thu gọn" : "Chọn phường/xã"}
                </button>
                <button type="button" className="text-[#b32d2e] hover:underline" onClick={() => onChange(areas.filter((item) => item.provinceId !== area.provinceId))}>
                  Bỏ
                </button>
              </span>
            </div>
            {expanded === area.provinceId && (
              <WardChecklist area={area} onChange={(next) => onChange(areas.map((item) => (item.provinceId === next.provinceId ? next : item)))} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function WardChecklist({ area, onChange }: { area: RuleArea; onChange: (area: RuleArea) => void }) {
  const wards = useApiQuery(`rule-wards:${area.provinceId}`, () => getWards(area.provinceId));
  const [search, setSearch] = useState("");
  const keyword = search.trim().toLowerCase();
  const visible = (wards.data ?? []).filter((ward) => !keyword || ward.wardName.toLowerCase().includes(keyword));

  function toggle(wardId: number, wardName: string) {
    const index = area.wardIds.indexOf(wardId);
    if (index >= 0) {
      onChange({ ...area, wardIds: area.wardIds.filter((id) => id !== wardId), wardNames: area.wardNames.filter((_, i) => i !== index) });
    } else {
      onChange({ ...area, wardIds: [...area.wardIds, wardId], wardNames: [...area.wardNames, wardName] });
    }
  }

  return (
    <div className="mt-2 space-y-2">
      <p className="text-[12px] text-[#646970]">Không chọn phường/xã nào = áp dụng toàn tỉnh.</p>
      <input className={adminFieldClassName} placeholder="Tìm phường/xã…" value={search} onChange={(event) => setSearch(event.target.value)} />
      <div className="grid max-h-48 grid-cols-2 gap-1 overflow-y-auto">
        {wards.loading && <span className="text-[#646970]">Đang tải…</span>}
        {visible.map((ward) => (
          <label key={ward.wardId} className="flex items-center gap-2">
            <input type="checkbox" checked={area.wardIds.includes(ward.wardId)} onChange={() => toggle(ward.wardId, ward.wardName)} />
            {ward.wardName}
          </label>
        ))}
      </div>
    </div>
  );
}
