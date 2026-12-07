import { useEffect, useEffectEvent, useState } from "react";
import { getProvinces, type Province } from "@/features/locations/api";
import { getProduct } from "@/features/products/api";
import type { Product } from "@/features/products/types";
import { getProfile } from "@/features/users/api";
import type { UserAddress, UserProfile } from "@/features/users/types";
import { getToken } from "@/lib/auth-storage";

type LoadedData = { profile: UserProfile; provinces: Province[] };

/** Tải dữ liệu ban đầu của trang thanh toán: sản phẩm, hồ sơ người dùng, danh sách tỉnh. */
export function useCheckoutData(productId: string, onLoaded: (data: LoadedData) => void) {
  const [hasToken, setHasToken] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);

  const handleLoaded = useEffectEvent(onLoaded);

  useEffect(() => {
    let active = true;
    const finishEarly = (apply: () => void) => {
      Promise.resolve().then(() => {
        if (!active) return;
        apply();
        setLoading(false);
      });
    };

    if (!getToken()) {
      finishEarly(() => setHasToken(false));
      return () => {
        active = false;
      };
    }

    if (!productId) {
      finishEarly(() => setLoadError("Vui lòng chọn sản phẩm trước khi thanh toán."));
      return () => {
        active = false;
      };
    }

    Promise.all([getProduct(productId), getProfile(), getProvinces()])
      .then(([loadedProduct, profile, provinces]) => {
        if (!active) return;
        setProduct(loadedProduct);
        setSavedAddresses(profile.addresses ?? []);
        handleLoaded({ profile, provinces });
      })
      .catch((error: Error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  return { hasToken, loading, loadError, product, savedAddresses };
}
