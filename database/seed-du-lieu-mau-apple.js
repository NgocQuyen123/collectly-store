#!/usr/bin/env node
/**
 * Seed dữ liệu mẫu Apple cho Collectly Store (gọi API admin, không upload ảnh).
 *
 * Cách chạy (backend phải đang chạy ở cổng 4000):
 *   node seed-du-lieu-mau-apple.js
 * Script sẽ hỏi email + mật khẩu admin (không lưu lại), hoặc đặt sẵn biến môi trường:
 *   COLLECTLY_ADMIN_EMAIL=... COLLECTLY_ADMIN_PASSWORD=... node seed-du-lieu-mau-apple.js
 *
 * - Giữ nguyên 6 danh mục cha hiện có (Điện thoại, Laptop, Máy tính bảng,
 *   Đồng hồ thông minh, Tai nghe, Phụ kiện), chỉ thêm danh mục con + sản phẩm Apple.
 * - Chạy lại không tạo trùng: mục đã tồn tại (trùng slug) sẽ được bỏ qua.
 * - Mỗi sản phẩm có 1 ảnh riêng (IMG_BY_SLUG); script tự tải về và upload lên
 *   Cloudinary của nhóm qua API backend, rồi lưu URL Cloudinary vào sản phẩm.
 *   URL đã upload nằm trong seed-image-cache.json cạnh file script này.
 *   Chạy lại script sẽ cập nhật ảnh cho sản phẩm đã tồn tại, không tạo trùng.
 *   Muốn đổi ảnh: sửa URL tương ứng trong IMG_BY_SLUG.
 */
"use strict";
const readline = require("node:readline");
const fs = require("node:fs");
const path = require("node:path");

const API = process.env.COLLECTLY_API || "http://127.0.0.1:4000/api";

// ------------------------------------------------------------------ ảnh mẫu
const IMG = {
  iphone: [
    "https://dwecxxryy5p59.cloudfront.net/catalogs/0/9/e/4/09e4f612d1076911a7e1abaffff575ea6c96575f_8c1a3cbf6186a88526d0552e4c4d0bc29518c6c0368fa6aa8d8ca7638c4404c5.jpeg",
    "https://r3.whistleout.com/public/images/articles/2024/09/Apple-iPhone-16-Pro-finish-lineup.jpg",
    "https://gadgets.mydigiqr.com/wp-content/uploads/2024/12/all_colors__fdpduog7urm2_large_2x-1-5.jpg",
    "https://res.cloudinary.com/p52iqqul/image/upload/smartphone.webp",
  ],
  mac: [
    "https://blog.plaisio.gr/sites/default/files/uploads/2019/01/MacBook_Air.jpg",
    "https://media.ldlc.com/r1600/ld/products/00/04/41/46/LD0004414697_2_0005121824_0005121987_0005896495.jpg",
    "https://i.pinimg.com/originals/fb/7d/a0/fb7da0c2c0bd82f676b758bed23f2eab.jpg",
  ],
  ipad: [
    "https://m.media-amazon.com/images/I/510wisVosNL.jpg_BO30,255,255,255_UF900,850_SR1910,1000,0,C_QL100_.jpg",
  ],
  watch: [
    "https://wallpapercrafter.com/desktop1/539752-silver-iWatch-smart-watch-Apple-Watch-Series-2.jpg",
    "https://tech.trade/images/thumbs/0011228_apple-watch-sport-silver-aluminium-smart-watch-with-white-sport-band-gold-grade-refurbished.jpg",
  ],
  airpods: [
    "https://cdn.cs.1worldsync.com/43/70/43705c40-0be2-4ca6-b17c-d04dcc105d4b.jpg",
    "https://www.thumbsup.in.th/wp-content/uploads/2026/05/Apple-AirPods-Pro-3-hero-2509091.jpg",
  ],
  accessory: [
    "https://cdn-shopkit.com/usercontent/phoneplace/media/images/e3a3187-magsafe-charger.png",
    "https://www.megamobile.be/images/uploads/1609329031_6189655_2_3.jpg",
  ],
};

const IMG_BY_SLUG = {
  "iphone-17-pro-max": "https://d3b5y1g8azqxd9.cloudfront.net/da080c37-f610-4247-ada0-412c27a39d34.png",
  "iphone-17-pro": "https://macone.vn/wp-content/uploads/2025/09/iPhone-17-Pro-Cam-Vu-Tru-2.png",
  "iphone-17": "https://substackcdn.com/image/fetch/$s_!Stev!,w_1456,c_limit,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F776d8bf5-fecb-4c05-b697-c5748c4b6baf_640x896.png",
  "iphone-air": "https://ifdalivestorage.blob.core.windows.net/user-uploads/7469/764545/c0d2810f-0e4e-42fe-964b-4d073e812a14/air_fw25bluet_34br_rgb_00-0174-891_v1_jn_f.jpg",
  "iphone-16-pro": "https://static01.galaxus.com/productimages/7/3/6/5/8/5/7/3/0/3/3/9/9/1/7/7/0/6/2/247329ff-b4ac-4d21-9cbb-f5bbaef67346_cropped.jpg_sea.jpeg",
  "iphone-16-plus": "https://d1tydw6090df56.cloudfront.net/products/1280x960/iphone-16-plus-white-0-b6f0938.jpg",
  "iphone-16": "https://www.jacamo.co.uk/i/3d795394452de546/original/b01ei693502s.jpg",
  "iphone-16e": "https://i.blogs.es/adf873/blob/original.png",
  "iphone-15-plus": "https://cdn.mos.cms.futurecdn.net/FSBxr7VJ7eQKsgyAbGt4gE.jpg",
  "iphone-15": "https://www.whiteteakllc.com/public/assets/products-custom/apple-iphone-15-8gb-ram-256gb-blue-1.jpg",
  "macbook-air-13-m4": "https://socialreturnwinkel.nl/api/product-afbeeldingen/producten/apple-macbook-air-13-m4-16-gb-256-gb.jpg",
  "macbook-air-15-m4": "https://i5.walmartimages.com/seo/2023-Apple-15-Inch-MacBook-Air-Laptop-Apple-M2-Chip-with-8-core-CPU-and-10-core-GPU-8GB-RAM-256GB-SSD-Storage-Midnight_f7f69324-2808-4ff1-a5b4-adbafd4e700c.2f5882be0df01e087a3295bbea0a2727.jpeg",
  "macbook-air-13-m3": "https://www.techspot.com/images/products/2024/laptops/org/2024-03-07-product-4.jpg",
  "macbook-pro-14-m4": "https://laptopmedia.com/wp-content/uploads/2024/10/b1-up-scaled-e1730320717181.jpg",
  "macbook-pro-14-m4-pro": "https://www.img-exellent.be/images/photolib/838472_1200x628.jpg",
  "macbook-pro-16-m4-pro": "https://macfinder.co.uk/wp-content/uploads/2023/03/img-MacBook-Pro-Retina-16-Inch-97612-scaled.jpg",
  "imac-24-m4": "https://www.kikspace.com/products/monitors/apple-imac-24-m4.jpeg",
  "ipad-pro-11-m4": "https://interlink-static3.tsbohemia.cz/ipad-pro-m4-11_ispt61643.jpg",
  "ipad-pro-13-m4": "https://cdn.awsli.com.br/2500x2500/2549/2549769/produto/273526835/prancheta-3-dzz3p1j5gw.jpg",
  "ipad-air-11-m3": "https://img.bobshop.co.za/f_auto,c_fit,w_900,h_900,d_notfound.png/https%3A%2F%2Fcomputergadgets.co.za%2Fwp-content%2Fuploads%2F2025%2F11%2F250714160020670567.png",
  "ipad-air-13-m3": "https://raylo.imgix.net/apple-ipad-air-2026-13-inch-blue.png?fm=avif&fit=fill&fill=solid&fill-color=00FFFFFF&trim=color&ar=80%3A140&auto=format&w=3840&q=30",
  "ipad-mini-7": "https://img1.kakaku.k-img.com/Images/news_icv/1200x630/2012102/20121024095658_960_.jpg",
  "ipad-11-a16": "https://www.macdata.se/stuff/bilder/ipad11.jpg",
  "apple-watch-series-11-42mm": "https://img2.comtrading.ua/image/39/85/1058539/14_ws4jv1v4.png",
  "apple-watch-series-11-46mm": "https://cdn.mall.adeptmind.ai/https%253A%252F%252Fcdn.tmobile.com%252Fcontent%252Fdam%252Ft-mobile%252Fen-p%252Finternet-devices%252Fapple%252FApple-Watch-Series-10-46mm%252FJet-Black-Aluminum-Black-Sport-Band%252FApple-Watch-Series-10-46mm-Jet-Black-Aluminum-Black-Sport-Band-frontimage.png_medium.webp",
  "apple-watch-series-10-42mm": "https://24hstore.vn/upload_images/images/2024/09/17/Apple_Watch_Series_10_42mm_LTE_Slate_Titanium_Sport_Band_Black_P_(4).jpg",
  "apple-watch-se-40mm": "https://m.media-amazon.com/images/I/61JV7KIDwpL.jpg_BO30,255,255,255_UF900,850_SR1910,1000,0,C_QL100_.jpg",
  "apple-watch-se-44mm": "https://cdn.cs.1worldsync.com/94/95/949547c6-2bfd-4dfb-a0e9-c39dd5b6075f.jpg",
  "apple-watch-ultra-3": "https://images.milledcdn.com/2022-09-26/_yqmUPO9bgfP1Kap/ZyMIzh9VZqWU.jpeg",
  "airpods-4": "https://static1.pocketlintimages.com/wordpress/wp-content/uploads/2024/12/apple-airpods-4th-generation-tag.jpg",
  "airpods-4-anc": "https://shop.magenta.at/img/zoom/5954_144008.png",
  "airpods-pro-3": "https://9to5toys.com/wp-content/uploads/sites/5/2026/06/AirPods-Pro-3-Prime-Day-deal.jpg",
  "airpods-pro-2": "https://www.epic.com.mt/wp-content/uploads/2023/03/AirPods_Pro_2nd-Gen-1.png",
  "airpods-max": "https://i.pinimg.com/originals/8e/d4/a0/8ed4a023f450cbb4f67d007247b5be8b.jpg",
  "sac-nhanh-20w-usb-c": "https://i.ebayimg.com/images/g/JTUAAOSwOENlFz7Y/s-l1600.jpg",
  "sac-magsafe": "https://cdn-shopkit.com/usercontent/phoneplace/media/images/e3a3187-magsafe-charger.png",
  "cap-sac-usb-c-1m": "https://images.fonearena.com/blog/wp-content/uploads/2023/09/Apple-240W-USB-C-Charge-Cable-2m.jpg",
  "op-lung-magsafe-iphone-17-pro": "https://www.red-dot.org/fileadmin/user_upload/projects_pim/2021/PD/48-07972-2021-5.jpg",
  "op-da-iphone-16": "https://i.etsystatic.com/62168783/r/il/6678ee/7776239698/il_1080xN.7776239698_1jko.jpg",
  "apple-pencil-pro": "https://prod2-media.electroplanet.ma/media/catalog/product/cache/fe7218fa206f7a550a07f49b9ea052d6/3/0/3038342-cb-31291_1.png",
  "apple-pencil-usb-c": "https://cdnp3.stackassets.com/4d8027cbd0acd5e98e4fd3f09642d22470f70d9e/store/85a589e25ca4b32e43a78820e50f14390e716fa40f173c99ee54b88a67f8/apple_pencil__bznzcb8von8i_large_2x.jpg",
  "magic-keyboard": "https://cdn.cs.1worldsync.com/43/21/4321d4b1-b625-4196-82b6-c97f15f8c64f.jpg",
  "magic-mouse": "https://c.cdnmp.net/786089799/p/l/6/apple-magic-mouse-3-2021-wireless-bluetooth-argintiu~8409316.jpg",
};

// ------------------------------------------------------- danh mục con theo cha
const CHILD_CATEGORIES = {
  "dien-thoai": [["iPhone 17", "iphone-17"], ["iPhone 16", "iphone-16"], ["iPhone 15", "iphone-15"]],
  "laptop": [["MacBook Air", "macbook-air"], ["MacBook Pro", "macbook-pro"], ["iMac", "imac"]],
  "may-tinh-bang": [["iPad Pro", "ipad-pro"], ["iPad Air", "ipad-air"], ["iPad mini", "ipad-mini"], ["iPad", "ipad"]],
  "dong-ho-thong-minh": [["Apple Watch Series", "apple-watch-series"], ["Apple Watch SE", "apple-watch-se"], ["Apple Watch Ultra", "apple-watch-ultra"]],
  "tai-nghe": [["AirPods", "airpods"], ["AirPods Pro", "airpods-pro"], ["AirPods Max", "airpods-max"]],
  "phu-kien": [["Sạc và cáp", "sac-va-cap"], ["Ốp lưng", "op-lung"], ["Apple Pencil", "apple-pencil"], ["Bàn phím và chuột", "ban-phim-chuot"]],
};

// ------------------------------------------------------------------ sản phẩm
// [tên, slug, danh-mục-con, nhóm-ảnh, giá-cơ-bản, khối-lượng-gram, nổi-bật, dung-lượng[], màu[[tên,hex]]]
const PRODUCTS = [
  ["iPhone 17 Pro Max", "iphone-17-pro-max", "iphone-17", "iphone", 37990000, 233, true, ["256GB", "512GB", "1TB"], [["Titan tự nhiên", "#c2bcb2"], ["Titan đen", "#3c3c3d"]]],
  ["iPhone 17 Pro", "iphone-17-pro", "iphone-17", "iphone", 34990000, 206, true, ["256GB", "512GB"], [["Titan trắng", "#f2f1ed"], ["Titan xanh", "#3f4a5a"]]],
  ["iPhone 17", "iphone-17", "iphone-17", "iphone", 24990000, 177, true, ["256GB", "512GB"], [["Trắng", "#f5f5f7"], ["Đen", "#1d1d1f"], ["Xanh lam", "#a7c1d9"]]],
  ["iPhone Air", "iphone-air", "iphone-17", "iphone", 31990000, 165, false, ["256GB", "512GB"], [["Trắng mây", "#f0efe9"], ["Đen không gian", "#2e2c2e"]]],
  ["iPhone 16 Pro", "iphone-16-pro", "iphone-16", "iphone", 28990000, 199, false, ["128GB", "256GB", "512GB"], [["Titan sa mạc", "#b8a48e"], ["Titan đen", "#3c3c3d"]]],
  ["iPhone 16 Plus", "iphone-16-plus", "iphone-16", "iphone", 22990000, 199, false, ["128GB", "256GB"], [["Hồng", "#f2c4ce"], ["Xanh mòng két", "#b8d8d0"]]],
  ["iPhone 16", "iphone-16", "iphone-16", "iphone", 19990000, 170, true, ["128GB", "256GB"], [["Trắng", "#f5f5f7"], ["Đen", "#1d1d1f"], ["Xanh lưu ly", "#5b7fa6"]]],
  ["iPhone 16e", "iphone-16e", "iphone-16", "iphone", 16990000, 167, false, ["128GB", "256GB"], [["Trắng", "#f5f5f7"], ["Đen", "#1d1d1f"]]],
  ["iPhone 15 Plus", "iphone-15-plus", "iphone-15", "iphone", 19490000, 201, false, ["128GB", "256GB"], [["Hồng", "#e8c8d0"], ["Xanh dương", "#c8d8e0"]]],
  ["iPhone 15", "iphone-15", "iphone-15", "iphone", 16490000, 171, false, ["128GB", "256GB"], [["Đen", "#1d1d1f"], ["Xanh lá", "#c8d8c0"]]],
  ["MacBook Air 13 inch M4", "macbook-air-13-m4", "macbook-air", "mac", 26990000, 1240, true, ["256GB", "512GB"], [["Bạc", "#e3e4e5"], ["Xanh da trời", "#c8d8e0"], ["Đêm xanh", "#2e3641"]]],
  ["MacBook Air 15 inch M4", "macbook-air-15-m4", "macbook-air", "mac", 32990000, 1510, false, ["256GB", "512GB"], [["Bạc", "#e3e4e5"], ["Ánh sao", "#e8e0d0"]]],
  ["MacBook Air 13 inch M3", "macbook-air-13-m3", "macbook-air", "mac", 24490000, 1240, false, ["256GB", "512GB"], [["Xám không gian", "#7d7e80"], ["Bạc", "#e3e4e5"]]],
  ["MacBook Pro 14 inch M4", "macbook-pro-14-m4", "macbook-pro", "mac", 39990000, 1550, true, ["512GB", "1TB"], [["Bạc", "#e3e4e5"], ["Đen không gian", "#2e2c2e"]]],
  ["MacBook Pro 14 inch M4 Pro", "macbook-pro-14-m4-pro", "macbook-pro", "mac", 49990000, 1600, false, ["512GB", "1TB"], [["Đen không gian", "#2e2c2e"], ["Bạc", "#e3e4e5"]]],
  ["MacBook Pro 16 inch M4 Pro", "macbook-pro-16-m4-pro", "macbook-pro", "mac", 59990000, 2140, false, ["512GB", "1TB"], [["Đen không gian", "#2e2c2e"]]],
  ["iMac 24 inch M4", "imac-24-m4", "imac", "mac", 34990000, 4430, false, ["256GB", "512GB"], [["Xanh dương", "#a8c8e8"], ["Bạc", "#e3e4e5"], ["Hồng", "#f0c8d8"]]],
  ["iPad Pro 11 inch M4", "ipad-pro-11-m4", "ipad-pro", "ipad", 28990000, 444, true, ["256GB", "512GB", "1TB"], [["Bạc", "#e3e4e5"], ["Đen không gian", "#2e2c2e"]]],
  ["iPad Pro 13 inch M4", "ipad-pro-13-m4", "ipad-pro", "ipad", 37990000, 579, false, ["256GB", "512GB"], [["Đen không gian", "#2e2c2e"], ["Bạc", "#e3e4e5"]]],
  ["iPad Air 11 inch M3", "ipad-air-11-m3", "ipad-air", "ipad", 17990000, 460, true, ["128GB", "256GB"], [["Xanh dương", "#c8d8e8"], ["Tím", "#d8c8e0"], ["Ánh sao", "#e8e0d0"]]],
  ["iPad Air 13 inch M3", "ipad-air-13-m3", "ipad-air", "ipad", 21990000, 616, false, ["128GB", "256GB"], [["Xám không gian", "#7d7e80"], ["Xanh dương", "#c8d8e8"]]],
  ["iPad mini 7", "ipad-mini-7", "ipad-mini", "ipad", 13990000, 293, false, ["128GB", "256GB"], [["Tím", "#d8c8e0"], ["Xanh dương", "#c8d8e8"]]],
  ["iPad 11 inch A16", "ipad-11-a16", "ipad", "ipad", 9990000, 477, false, ["128GB", "256GB"], [["Bạc", "#e3e4e5"], ["Hồng", "#f0c8d8"], ["Vàng", "#f0e0a8"]]],
  ["Apple Watch Series 11 42mm", "apple-watch-series-11-42mm", "apple-watch-series", "watch", 10990000, 30, true, ["GPS", "GPS + Cellular"], [["Đen bóng", "#1d1d1f"], ["Bạc", "#e3e4e5"]]],
  ["Apple Watch Series 11 46mm", "apple-watch-series-11-46mm", "apple-watch-series", "watch", 11990000, 37, false, ["GPS", "GPS + Cellular"], [["Bạc", "#e3e4e5"], ["Vàng hồng", "#e8c8b8"]]],
  ["Apple Watch Series 10 42mm", "apple-watch-series-10-42mm", "apple-watch-series", "watch", 9490000, 30, false, ["GPS"], [["Đen bóng", "#1d1d1f"], ["Bạc", "#e3e4e5"]]],
  ["Apple Watch SE 40mm", "apple-watch-se-40mm", "apple-watch-se", "watch", 6490000, 26, false, ["GPS"], [["Ánh sao", "#e8e0d0"], ["Đêm xanh", "#2e3641"]]],
  ["Apple Watch SE 44mm", "apple-watch-se-44mm", "apple-watch-se", "watch", 7490000, 33, false, ["GPS", "GPS + Cellular"], [["Bạc", "#e3e4e5"], ["Ánh sao", "#e8e0d0"]]],
  ["Apple Watch Ultra 3", "apple-watch-ultra-3", "apple-watch-ultra", "watch", 21990000, 61, true, ["GPS + Cellular"], [["Titan tự nhiên", "#c2bcb2"], ["Titan đen", "#3c3c3d"]]],
  ["AirPods 4", "airpods-4", "airpods", "airpods", 3490000, 50, false, ["Tiêu chuẩn"], [["Trắng", "#f5f5f7"]]],
  ["AirPods 4 chống ồn chủ động", "airpods-4-anc", "airpods", "airpods", 4790000, 50, false, ["Chống ồn chủ động"], [["Trắng", "#f5f5f7"]]],
  ["AirPods Pro 3", "airpods-pro-3", "airpods-pro", "airpods", 6990000, 60, true, ["USB-C"], [["Trắng", "#f5f5f7"]]],
  ["AirPods Pro 2", "airpods-pro-2", "airpods-pro", "airpods", 5490000, 60, false, ["USB-C"], [["Trắng", "#f5f5f7"]]],
  ["AirPods Max", "airpods-max", "airpods-max", "airpods", 13990000, 385, false, ["USB-C"], [["Đêm xanh", "#2e3641"], ["Ánh sao", "#e8e0d0"], ["Tím", "#d8c8e0"]]],
  ["Sạc nhanh 20W USB-C", "sac-nhanh-20w-usb-c", "sac-va-cap", "accessory", 549000, 60, false, ["20W"], [["Trắng", "#f5f5f7"]]],
  ["Sạc MagSafe", "sac-magsafe", "sac-va-cap", "accessory", 1090000, 80, false, ["1m", "2m"], [["Trắng", "#f5f5f7"]]],
  ["Cáp sạc USB-C 1m", "cap-sac-usb-c-1m", "sac-va-cap", "accessory", 490000, 40, false, ["1m", "2m"], [["Trắng", "#f5f5f7"]]],
  ["Ốp lưng MagSafe iPhone 17 Pro", "op-lung-magsafe-iphone-17-pro", "op-lung", "accessory", 1290000, 40, false, ["Trong suốt"], [["Trong suốt", "#e8e8e8"]]],
  ["Ốp da iPhone 16", "op-da-iphone-16", "op-lung", "accessory", 1490000, 45, false, ["Da thật"], [["Nâu", "#8a5a3b"], ["Đen", "#1d1d1f"]]],
  ["Apple Pencil Pro", "apple-pencil-pro", "apple-pencil", "accessory", 3490000, 20, true, ["Tiêu chuẩn"], [["Trắng", "#f5f5f7"]]],
  ["Apple Pencil USB-C", "apple-pencil-usb-c", "apple-pencil", "accessory", 2190000, 20, false, ["USB-C"], [["Trắng", "#f5f5f7"]]],
  ["Magic Keyboard", "magic-keyboard", "ban-phim-chuot", "accessory", 2990000, 240, false, ["Touch ID"], [["Trắng", "#f5f5f7"], ["Đen", "#1d1d1f"]]],
  ["Magic Mouse", "magic-mouse", "ban-phim-chuot", "accessory", 1990000, 100, false, ["USB-C"], [["Trắng", "#f5f5f7"], ["Đen", "#1d1d1f"]]],
];

const SPECS = {
  iphone: [["Chip", "Apple A-series"], ["Màn hình", "Super Retina XDR OLED"], ["Camera", "Hệ thống camera kép/ba"], ["Kết nối", "5G, Wi-Fi 7, USB-C"]],
  mac: [["Chip", "Apple M-series"], ["Màn hình", "Liquid Retina"], ["Hệ điều hành", "macOS"], ["Kết nối", "Thunderbolt / USB-C, Wi-Fi 6E"]],
  ipad: [["Chip", "Apple M/A-series"], ["Màn hình", "Liquid Retina"], ["Bút cảm ứng", "Apple Pencil"], ["Kết nối", "Wi-Fi 6E, USB-C"]],
  watch: [["Màn hình", "Retina LTPO OLED"], ["Chống nước", "WR50"], ["Cảm biến", "Nhịp tim, SpO2, ECG"], ["Pin", "Tối đa 18–36 giờ"]],
  airpods: [["Chip", "Apple H-series"], ["Kết nối", "Bluetooth 5.3"], ["Chống ồn", "Tùy phiên bản"], ["Hộp sạc", "USB-C / MagSafe"]],
  accessory: [["Thương hiệu", "Apple"], ["Tương thích", "Thiết bị Apple"], ["Bảo hành", "12 tháng"]],
};

// -------------------------------------------------------------------- helpers
const stats = { created: 0, updated: 0, skipped: 0, failed: 0 };
let token = "";

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

function isDuplicate(status, data) {
  const msg = JSON.stringify(data || "").toLowerCase();
  return status === 409 || msg.includes("slug") && (msg.includes("tồn tại") || msg.includes("duplicate") || msg.includes("đã"));
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (a) => { rl.close(); resolve(a.trim()); }));
}

function slugifySku(slug, option, colorName) {
  const clean = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D").toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${clean(slug)}-${clean(option)}-${clean(colorName)}`.slice(0, 60);
}

function buildVariants(p) {
  const [name, slug, , imgGroup, basePrice, , , options, colors] = p;
  const images = IMG_BY_SLUG[slug] ? [IMG_BY_SLUG[slug]] : IMG[imgGroup];
  const variants = [];
  options.forEach((option, oi) => {
    colors.forEach(([colorName, hex], ci) => {
      if (oi > 0 && ci > 0) return; // giữ số biến thể gọn: đủ dung lượng cho màu đầu, thêm màu cho bản cơ bản
      const price = basePrice + oi * Math.round(basePrice * 0.12 / 10000) * 10000;
      variants.push({
        sku: slugifySku(slug, option, colorName),
        price,
        compareAtPrice: Math.round(price * 1.08 / 10000) * 10000,
        stock: 15 + ((oi * 7 + ci * 11) % 40),
        options: { phienBan: option },
        color: {
          name: colorName,
          hex,
          images: [{ url: images[(oi + ci) % images.length], alt: name }],
        },
      });
    });
  });
  return variants;
}

// ----------------------------------------------------------------------- main

// Tải ảnh mẫu về rồi upload lên Cloudinary của nhóm qua API backend.
// URL đã upload được lưu vào seed-image-cache.json để chạy lại không upload trùng.
const CACHE_FILE = path.join(__dirname, "seed-image-cache.json");
let imageCache = {};
try { imageCache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")); } catch {}

async function uploadImageToCloudinary(slug, sourceUrl, token) {
  if (imageCache[slug]) return imageCache[slug];
  const imgRes = await fetch(sourceUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!imgRes.ok) throw new Error(`tải ảnh lỗi ${imgRes.status}`);
  const buffer = Buffer.from(await imgRes.arrayBuffer());
  const contentType = imgRes.headers.get("content-type") || "image/jpeg";
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: contentType }), `${slug}.${ext}`);
  const upRes = await fetch(`${API}/products/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = await upRes.json().catch(() => ({}));
  if (!upRes.ok || !data.url) throw new Error(`upload lỗi ${upRes.status}: ${JSON.stringify(data)}`);
  imageCache[slug] = data.url;
  fs.writeFileSync(CACHE_FILE, JSON.stringify(imageCache, null, 2));
  return data.url;
}

async function main() {
  console.log(`Seed dữ liệu mẫu Apple → ${API}\n`);
  const email = process.env.COLLECTLY_ADMIN_EMAIL || (await ask("Email admin: "));
  const password = process.env.COLLECTLY_ADMIN_PASSWORD || (await ask("Mật khẩu admin: "));

  const login = await api("POST", "/auth/login", { email, password });
  if (login.status !== 200 || !login.data?.accessToken) {
    console.error("Đăng nhập thất bại:", login.status, JSON.stringify(login.data));
    console.error("Kiểm tra backend đã chạy chưa và tài khoản có quyền admin không.");
    process.exit(1);
  }
  token = login.data.accessToken;
  if (login.data.user?.role !== "admin") {
    console.error(`Tài khoản này có role "${login.data.user?.role}", cần admin để tạo dữ liệu.`);
    process.exit(1);
  }
  console.log(`Đăng nhập OK: ${login.data.user.email} (admin)\n`);

  // Danh mục: tìm cha theo slug, tạo con nếu chưa có
  const catRes = await api("GET", "/categories");
  const allCats = Array.isArray(catRes.data) ? catRes.data : catRes.data?.data || [];
  const bySlug = new Map(allCats.map((c) => [c.slug, c]));
  const childIdBySlug = new Map();

  for (const [parentSlug, children] of Object.entries(CHILD_CATEGORIES)) {
    let parent = bySlug.get(parentSlug);
    if (!parent) {
      const created = await api("POST", "/categories", { name: parentSlug, slug: parentSlug, image: "", order: 99 });
      if (created.status === 201) { parent = created.data; stats.created++; }
      else { console.error(`Không tạo được danh mục cha ${parentSlug}:`, created.status); stats.failed++; continue; }
    }
    for (const [name, slug] of children) {
      const existing = bySlug.get(slug);
      if (existing) { childIdBySlug.set(slug, existing.id || existing._id); stats.skipped++; continue; }
      const res = await api("POST", "/categories", {
        name, slug, parentId: parent.id || parent._id,
        image: parent.image || "", order: 1,
      });
      if (res.status === 201) { childIdBySlug.set(slug, res.data.id || res.data._id); stats.created++; console.log(`+ Danh mục con: ${name}`); }
      else if (isDuplicate(res.status, res.data)) { stats.skipped++; }
      else { stats.failed++; console.error(`! Danh mục ${name} lỗi ${res.status}:`, JSON.stringify(res.data)); }
    }
  }

  // Thương hiệu Apple
  let brandId;
  const brandRes = await api("GET", "/brands");
  const brands = Array.isArray(brandRes.data) ? brandRes.data : brandRes.data?.data || [];
  const apple = brands.find((b) => b.slug === "apple");
  if (apple) { brandId = apple.id || apple._id; stats.skipped++; }
  else {
    const res = await api("POST", "/brands", { name: "Apple", slug: "apple", description: "Thương hiệu Apple" });
    if (res.status === 201) { brandId = res.data.id || res.data._id; stats.created++; console.log("+ Thương hiệu: Apple"); }
    else { stats.failed++; console.error("! Tạo thương hiệu Apple lỗi", res.status, JSON.stringify(res.data)); }
  }

  // Sản phẩm
  const existingProductIdBySlug = new Map();
  for (const pathTry of ["/admin/products?limit=200", "/admin/products", "/products?limit=200"]) {
    const listRes = await api("GET", pathTry);
    const arr = Array.isArray(listRes.data) ? listRes.data
      : listRes.data?.data || listRes.data?.items || listRes.data?.products || [];
    if (arr.length) {
      for (const item of arr) if (item.slug) existingProductIdBySlug.set(item.slug, item.id || item._id);
      break;
    }
  }

  console.log("\nĐang đưa ảnh sản phẩm lên Cloudinary của nhóm...");
  for (const p of PRODUCTS) {
    const source = IMG_BY_SLUG[p[0]];
    if (!source || source.includes("res.cloudinary.com")) continue;
    try {
      IMG_BY_SLUG[p[0]] = await uploadImageToCloudinary(p[0], source, token);
      console.log(`  ↑ ${p[1]}`);
    } catch (err) {
      console.error(`  ! ${p[1]}: ${err.message} (giữ URL gốc)`);
    }
  }

  for (const p of PRODUCTS) {
    const [name, slug, childSlug, imgGroup, , weight, featured] = p;
    const categoryId = childIdBySlug.get(childSlug);
    if (!categoryId) { stats.failed++; console.error(`! Bỏ qua ${name}: thiếu danh mục con ${childSlug}`); continue; }
    const res = await api("POST", "/products", {
      name, slug, categoryId, brandId,
      description: `${name} chính hãng Apple, bảo hành 12 tháng tại Collectly Store.`,
      coverImage: IMG_BY_SLUG[slug] || IMG[imgGroup][0],
      isActive: true,
      isFeatured: featured,
      weight,
      specs: (SPECS[imgGroup] || []).map(([n, v]) => ({ name: n, value: v })),
      variants: buildVariants(p),
    });
    if (res.status === 201) { stats.created++; console.log(`+ Sản phẩm: ${name}`); }
    else if (isDuplicate(res.status, res.data)) {
      const existingId = existingProductIdBySlug.get(slug);
      if (existingId) {
        const patch = await api("PATCH", `/products/${existingId}`, {
          coverImage: IMG_BY_SLUG[slug] || IMG[imgGroup][0],
          variants: buildVariants(p),
        });
        if (patch.status === 200) { stats.updated++; console.log(`~ Đã cập nhật ảnh: ${name}`); }
        else { stats.failed++; console.error(`! Cập nhật ảnh ${name} lỗi ${patch.status}:`, JSON.stringify(patch.data)); }
      } else { stats.skipped++; console.log(`= Đã có, bỏ qua: ${name}`); }
    }
    else { stats.failed++; console.error(`! ${name} lỗi ${res.status}:`, JSON.stringify(res.data)); }
  }

  console.log(`\nHoàn tất: tạo mới ${stats.created}, cập nhật ảnh ${stats.updated}, bỏ qua ${stats.skipped}, lỗi ${stats.failed}.`);
  console.log("Mở http://localhost:3000/cua-hang để xem dữ liệu mẫu.");
}

main().catch((err) => {
  console.error("Lỗi không mong đợi:", err.message);
  console.error("Backend đã chạy ở cổng 4000 chưa? (cd backend && npm run start:dev)");
  process.exit(1);
});
