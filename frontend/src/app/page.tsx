import { FeaturedSection } from "@/features/home/components/featured-section";
import { HomeHero } from "@/features/home/components/home-hero";
import { Manifesto } from "@/features/home/components/manifesto";
import { ProductList } from "@/features/products/product-list";

// Trang chủ ghép nhiều feature (home + products) ở tầng app/ để các feature không import lẫn nhau.
export default function Home() {
  return (
    <main>
      <HomeHero />
      <FeaturedSection>
        <ProductList />
      </FeaturedSection>
      <Manifesto />
    </main>
  );
}
