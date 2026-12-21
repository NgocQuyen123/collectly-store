/**
 * Slide mặc định của băng chuyền cuối trang chủ (ảnh trong `src/images`).
 * Ảnh lấy từ trang chủ apple.com/vn — CHỈ dùng khi chạy local để học, không triển khai công khai.
 */
import chiefOfWarSmall from "@/images/gallery-chief-of-war-small.jpg";
import chiefOfWar from "@/images/gallery-chief-of-war.jpg";
import downCemeteryRoadSmall from "@/images/gallery-down-cemetery-road-small.jpg";
import downCemeteryRoad from "@/images/gallery-down-cemetery-road.jpg";
import familyPlanSmall from "@/images/gallery-family-plan-2-small.jpg";
import familyPlan from "@/images/gallery-family-plan-2.jpg";
import knifeEdgeSmall from "@/images/gallery-knife-edge-small.jpg";
import knifeEdge from "@/images/gallery-knife-edge.jpg";
import lastFrontierSmall from "@/images/gallery-last-frontier-small.jpg";
import lastFrontier from "@/images/gallery-last-frontier.jpg";
import lostBusSmall from "@/images/gallery-lost-bus-small.jpg";
import lostBus from "@/images/gallery-lost-bus.jpg";
import morningShowSmall from "@/images/gallery-morning-show-small.jpg";
import morningShow from "@/images/gallery-morning-show.jpg";
import pluribusSmall from "@/images/gallery-pluribus-small.jpg";
import pluribus from "@/images/gallery-pluribus.jpg";
import slowHorsesSmall from "@/images/gallery-slow-horses-small.jpg";
import slowHorses from "@/images/gallery-slow-horses.jpg";
import type { GallerySlide } from "./types";

const HREF = "/cua-hang";

function slide(
  id: string,
  title: string,
  genre: string,
  tagline: string,
  image: { src: string },
  mobileImage: { src: string },
): GallerySlide {
  return { id, title, genre, tagline, image: image.src, mobileImage: mobileImage.src, href: HREF, ctaLabel: "Xem ngay" };
}

export const SHOWCASE_GALLERY: GallerySlide[] = [
  slide(
    "family-plan-2",
    "Kế Hoạch Bảo Vệ Gia Đình 2",
    "Hài",
    "Gia đình vẫn vậy. Kế hoạch thì mới toanh.",
    familyPlan,
    familyPlanSmall,
  ),
  slide("pluribus", "Kẻ Lạc Loài", "Tâm lý", "Hạnh phúc chỉ là một trạng thái của tâm trí.", pluribus, pluribusSmall),
  slide(
    "down-cemetery-road",
    "Đường Về Cõi Chết",
    "Giật gân",
    "Tò mò sẽ rước họa vào thân.",
    downCemeteryRoad,
    downCemeteryRoadSmall,
  ),
  slide(
    "slow-horses",
    "Những Điệp Viên Hết Thời",
    "Giật gân",
    "Những điệp viên bất kham nhất của MI5 đã trở lại và lọt vào tầm ngắm.",
    slowHorses,
    slowHorsesSmall,
  ),
  slide(
    "knife-edge",
    "Đấu Trường Ẩm Thực",
    "Tài liệu",
    "Niềm đam mê là nguyên liệu quyết định chiến thắng.",
    knifeEdge,
    knifeEdgeSmall,
  ),
  slide(
    "last-frontier",
    "Biên Giới Cuối Cùng",
    "Hành động",
    "Alaska mênh mông vô tận. Không một nơi ẩn náu.",
    lastFrontier,
    lastFrontierSmall,
  ),
  slide("morning-show", "Bản Tin Sáng", "Tâm lý", "Sự thật luôn là tiêu điểm.", morningShow, morningShowSmall),
  slide(
    "lost-bus",
    "Chuyến Xe Buýt Giữa Biển Lửa",
    "Giật gân",
    "Hành trình giành giật sự sống dựa trên một câu chuyện có thật.",
    lostBus,
    lostBusSmall,
  ),
  slide(
    "chief-of-war",
    "Chiến Tướng",
    "Tâm lý",
    "Một chiến binh dũng mãnh người Hawaii bắt đầu hành trình theo đuổi sứ mệnh thống nhất dân tộc mình.",
    chiefOfWar,
    chiefOfWarSmall,
  ),
];
