import { Img } from "@/components/ui/img";
import type { VariantImage } from "../types";

type GalleryProps = { images: VariantImage[]; name: string; active: number; onSelect: (index: number) => void };

/** Ảnh lớn + dải ảnh nhỏ của màu đang chọn. */
export function ProductGallery({ images, name, active, onSelect }: GalleryProps) {
  const current = images[active];
  return (
    <div className="pdp-gallery">
      <div className="pdp-stage">
        {current ? (
          <Img src={current.url} alt={current.alt || name} loading="eager" />
        ) : (
          <span className="tile-placeholder">{name.charAt(0)}</span>
        )}
      </div>
      {images.length > 1 && (
        <div className="pdp-thumbs" role="tablist" aria-label="Ảnh sản phẩm">
          {images.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              role="tab"
              aria-selected={index === active}
              className={index === active ? "active" : ""}
              onClick={() => onSelect(index)}
            >
              <Img src={image.url} alt={`${name} — ảnh ${index + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
