import Link from "next/link";
import type { Brand } from "@/features/products/types";
import { MetaBox } from "../../components/meta-box";
import { adminFieldClassName } from "../../components/form-styles";

/** Chọn thương hiệu (tuỳ chọn). */
export function BrandBox({
  brands,
  value,
  onChange,
}: {
  brands: Brand[];
  value: string;
  onChange: (brandId: string) => void;
}) {
  return (
    <MetaBox title="Thương hiệu" bodyClassName="space-y-2 p-4 text-[13px]">
      <select className={adminFieldClassName} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">— Không chọn —</option>
        {brands.map((brand) => (
          <option key={brand._id} value={brand._id}>
            {brand.name}
          </option>
        ))}
      </select>
      <Link href="/admin/brands" className="text-[12px] text-[#2271b1] hover:underline">
        Quản lý thương hiệu
      </Link>
    </MetaBox>
  );
}
