"use client";

import { useState } from "react";
import { getProvinces } from "@/features/locations/api";
import { useApiQuery } from "@/lib/use-api-query";
import { adminFieldClassName } from "../../components/form-styles";
import { getAdminProducts } from "../../products/api";
import { AUDIENCE_TEXT, type AudienceType, type CampaignAudience } from "../types";

type Props = { audience: CampaignAudience; onChange: (change: Partial<CampaignAudience>) => void };

/** Chọn đối tượng nhận: tất cả / theo tỉnh / đã mua sản phẩm. */
export function AudiencePicker({ audience, onChange }: Props) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-4">
        {(Object.keys(AUDIENCE_TEXT) as AudienceType[]).map((type) => (
          <label key={type} className="flex items-center gap-1.5">
            <input type="radio" name="audience" checked={audience.type === type} onChange={() => onChange({ type })} />
            {AUDIENCE_TEXT[type]}
          </label>
        ))}
      </div>
      {audience.type === "province" && <ProvinceChecklist value={audience.provinceIds} onChange={(provinceIds) => onChange({ provinceIds })} />}
      {audience.type === "purchased" && <ProductChecklist value={audience.productIds} onChange={(productIds) => onChange({ productIds })} />}
    </div>
  );
}

function ProvinceChecklist({ value, onChange }: { value: number[]; onChange: (value: number[]) => void }) {
  const provinces = useApiQuery("campaign-provinces", () => getProvinces());
  return (
    <div className="grid max-h-44 grid-cols-2 gap-1 overflow-y-auto border border-[#dcdcde] p-2 sm:grid-cols-3">
      {provinces.loading && <span className="text-[#646970]">Đang tải…</span>}
      {provinces.data?.map((province) => (
        <label key={province.provinceId} className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={value.includes(province.provinceId)}
            onChange={(event) =>
              onChange(event.target.checked ? [...value, province.provinceId] : value.filter((id) => id !== province.provinceId))
            }
          />
          {province.provinceName}
        </label>
      ))}
    </div>
  );
}

function ProductChecklist({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const products = useApiQuery(`campaign-products:${keyword}`, () => getAdminProducts({ search: keyword || undefined }));
  return (
    <div className="space-y-2 border border-[#dcdcde] p-2">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setKeyword(search.trim());
        }}
      >
        <input className={adminFieldClassName} placeholder="Tìm sản phẩm…" value={search} onChange={(event) => setSearch(event.target.value)} />
      </form>
      <p className="text-[12px] text-[#646970]">Đã chọn {value.length} sản phẩm.</p>
      <div className="max-h-44 space-y-1 overflow-y-auto">
        {products.data?.slice(0, 50).map((product) => (
          <label key={product._id} className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={value.includes(product._id)}
              onChange={(event) => onChange(event.target.checked ? [...value, product._id] : value.filter((id) => id !== product._id))}
            />
            {product.name}
          </label>
        ))}
      </div>
    </div>
  );
}
