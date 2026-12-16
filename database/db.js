// Copy toàn bộ file này, dán vào tab mongosh trong Compass rồi Enter.
// Giống CREATE TABLE: khai báo sẵn các trường, kiểu dữ liệu, trường bắt buộc.
// Collection đã tồn tại thì báo "already exists", bỏ qua được.

use("collectly-store")

// ============================================================
// COLLECTION: categories (Danh mục sản phẩm, có 2 cấp: cha -> con)
// ============================================================
db.createCollection("categories", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "slug", "image"],            // 3 field bắt buộc phải có khi thêm danh mục
      properties: {
        name: { bsonType: "string" },                 // [BẮT BUỘC] Tên danh mục hiển thị. VD: "Điện thoại", "iPhone"
        slug: { bsonType: "string" },                 // [BẮT BUỘC] Chuỗi làm đường dẫn URL, không dấu. VD: "iphone" (cần unique, xem index cuối file)
        parentId: { bsonType: ["objectId", "null"] }, // _id của danh mục cha. null hoặc không có = danh mục CHA (gốc). Có giá trị = danh mục CON. VD: "iPhone" có parentId là _id của "Điện thoại"
        image: { bsonType: "string" },                // [BẮT BUỘC] Link ảnh đại diện danh mục
        order: { bsonType: "number" }                 // Số thứ tự khi hiển thị menu. Số nhỏ hiện trước
      }
    }
  }
})

// ============================================================
// COLLECTION: products (Sản phẩm)
// ============================================================
db.createCollection("products", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "slug", "categoryId", "variants"],   // 4 field bắt buộc khi thêm sản phẩm
      properties: {
        name: { bsonType: "string" },                 // [BẮT BUỘC] Tên sản phẩm. VD: "MacBook Neo"
        slug: { bsonType: "string" },                 // [BẮT BUỘC] Chuỗi làm đường dẫn URL. VD: "macbook-neo" (cần unique)
        categoryId: { bsonType: "objectId" },         // [BẮT BUỘC] _id của danh mục CON (danh mục cuối). VD: "iPhone 17" trỏ tới "iPhone", KHÔNG trỏ tới "Điện thoại". Backend phải chặn chọn danh mục cha
        description: { bsonType: "string" },          // Mô tả sản phẩm
        isActive: { bsonType: "bool" },               // true = đang bán/hiển thị, false = ẩn khỏi cửa hàng
        createdAt: { bsonType: "date" },              // Ngày tạo sản phẩm
        updatedAt: { bsonType: "date" },              // Ngày cập nhật gần nhất (nhớ gán lại mỗi lần sửa)

        // ---------- Các phiên bản bán (mỗi phiên bản = 1 SKU) ----------
        variants: {                                   // [BẮT BUỘC] Danh sách phiên bản có thể mua
          bsonType: "array",
          minItems: 1,                                // Phải có ít nhất 1 phiên bản
          items: {
            bsonType: "object",
            required: ["sku", "price", "stock", "color"],   // Mỗi phiên bản bắt buộc có 4 field này
            properties: {
              sku: { bsonType: "string" },            // [BẮT BUỘC] Mã quản lý kho, không được trùng. VD: "MBN-8-256-SLV"
              price: { bsonType: "number", minimum: 0 },  // [BẮT BUỘC] Giá bán của phiên bản này (VNĐ), không âm
              stock: { bsonType: "number", minimum: 0 },  // [BẮT BUỘC] Số lượng tồn kho, không âm. 0 = hết hàng
              options: { bsonType: "object" },        // Tùy chọn cấu hình, thay đổi theo loại thiết bị. VD: { ram: "8GB", storage: "256GB" }

              // ---------- Màu và ảnh riêng của phiên bản ----------
              color: {                                // [BẮT BUỘC] Màu của phiên bản này
                bsonType: "object",
                required: ["name", "hex", "images"],
                properties: {
                  name: { bsonType: "string" },       // [BẮT BUỘC] Tên màu hiển thị. VD: "Bạc", "Đen"
                  hex: {                              // [BẮT BUỘC] Mã màu để vẽ chấm màu. Phải đúng dạng #RRGGBB. VD: "#e3e4e5"
                    bsonType: "string",
                    pattern: "^#[0-9a-fA-F]{6}$"
                  },
                  images: {                           // [BẮT BUỘC] Ảnh riêng của màu này (hiện khi khách chọn màu)
                    bsonType: "array",
                    minItems: 1,                      // Ít nhất 1 ảnh
                    items: {
                      bsonType: "object",
                      required: ["url"],
                      properties: {
                        url: { bsonType: "string" },  // [BẮT BUỘC] Đường dẫn ảnh
                        alt: { bsonType: "string" }   // Chữ mô tả ảnh (hỗ trợ SEO và người khiếm thị)
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
})

db.createCollection("users", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["name", "role"],
            properties: {
                name: { bsonType: "string" },
                email: { bsonType: "string" },
                username: { bsonType: "string" },
                passwordHash: { bsonType: "string" },
                passwordResetOtpHash: { bsonType: "string" },
                passwordResetOtpExpiresAt: { bsonType: "date" },
                passwordResetOtpSentAt: { bsonType: "date" },
                passwordResetOtpAttempts: { bsonType: "number", minimum: 0 },
                phone: { bsonType: "string" },
                role: { enum: ["customer", "staff", "admin"] },      // staff = nhân viên, quyền chi tiết ở "permissions"
                permissions: { bsonType: "array", items: { bsonType: "string" } },
                status: { enum: ["active", "locked"] },
                avatar: { bsonType: "string" },
                emailVerified: { bsonType: "bool" },
                createdAt: { bsonType: "date" },
                addresses: {
                    bsonType: "array",
                    items: {
                        bsonType: "object",
                        required: ["receiver", "phone", "detail"],
                        properties: {
                            receiver: { bsonType: "string" },
                            phone: { bsonType: "string" },
                            detail: { bsonType: "string" },
                            isDefault: { bsonType: "bool" }
                        }
                    }
                }
            }
        }
    }
})

db.createCollection("carts", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["userId", "items"],
            properties: {
                userId: { bsonType: "objectId" },
                updatedAt: { bsonType: "date" },
                items: {
                    bsonType: "array",
                    items: {
                        bsonType: "object",
                        required: ["productId", "sku", "quantity"],
                        properties: {
                            productId: { bsonType: "objectId" },
                            sku: { bsonType: "string" },
                            quantity: { bsonType: "number", minimum: 1 }
                        }
                    }
                }
            }
        }
    }
})

db.createCollection("orders", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["userId", "items", "shippingAddress", "totalPrice", "status"],
            properties: {
                userId: { bsonType: "objectId" },
                totalPrice: { bsonType: "number", minimum: 0 },
                paymentMethod: { enum: ["cod", "bank"] },
                // awaiting_payment = chờ chuyển khoản; awaiting_pickup = đã tạo vận đơn chờ lấy; returning/returned = hoàn hàng
                status: { enum: ["awaiting_payment", "pending", "confirmed", "awaiting_pickup", "shipping", "delivered", "returning", "returned", "cancelled"] },
                discount: { bsonType: "number", minimum: 0 },
                stockReserved: { bsonType: "bool" },
                // === SEPAY: CAC TRUONG MOI TRONG ORDERS ===
                paymentStatus: { enum: ["pending", "paid", "expired"] },
                code: { bsonType: "string" },
                source: { bsonType: "string" },
                metadata: { bsonType: "object" },
                expiresAt: { bsonType: "date" },
                paidAt: { bsonType: "date" },
                sepayTransactionId: { bsonType: "string" },
                referenceCode: { bsonType: "string" },
                receivedAmount: { bsonType: "number", minimum: 0 },
                manualReview: { bsonType: "bool" },
                manualReviewReason: { bsonType: "string" },
                // === HET CAC TRUONG SEPAY ===
                createdAt: { bsonType: "date" },
                shippingAddress: {
                    bsonType: "object",
                    required: ["receiver", "phone", "detail"],
                    properties: {
                        receiver: { bsonType: "string" },
                        phone: { bsonType: "string" },
                        detail: { bsonType: "string" }
                    }
                },
                items: {
                    bsonType: "array",
                    minItems: 1,
                    items: {
                        bsonType: "object",
                        required: ["productId", "sku", "name", "price", "quantity"],
                        properties: {
                            productId: { bsonType: "objectId" },
                            sku: { bsonType: "string" },
                            name: { bsonType: "string" },
                            color: { bsonType: "string" },
                            storage: { bsonType: "string" },
                            price: { bsonType: "number", minimum: 0 },
                            quantity: { bsonType: "number", minimum: 1 },
                            image: { bsonType: "string" }
                        }
                    }
                }
            }
        }
    }
})

// === SEPAY: COLLECTION MOI DE LUU WEBHOOK VA CHONG XU LY TRUNG ===
db.createCollection("webhook_logs", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["transactionId", "status"],
            properties: {
                transactionId: { bsonType: "string" },
                status: { enum: ["processing", "processed", "ignored", "manual_review", "failed"] },
                matchStatus: { enum: ["matched", "underpaid", "overpaid", "late", "unmatched"] },
                code: { bsonType: "string" },
                transferType: { bsonType: "string" },
                payload: { bsonType: "object" },
                error: { bsonType: "string" },
                createdAt: { bsonType: "date" },
                updatedAt: { bsonType: "date" }
            }
        }
    }
})
// === HET COLLECTION MOI webhook_logs ===

db.categories.createIndex({ slug: 1 }, { unique: true })
db.products.createIndex({ slug: 1 }, { unique: true })
db.products.createIndex({ categoryId: 1 })
// Cập nhật index email cũ để tài khoản username không cần email.
if (db.users.getIndexes().some(index => index.name === "email_1" && !index.sparse)) {
    db.users.dropIndex("email_1")
}
db.users.createIndex({ email: 1 }, { unique: true, sparse: true })
db.users.createIndex({ username: 1 }, { unique: true, sparse: true })
db.carts.createIndex({ userId: 1 }, { unique: true })
db.orders.createIndex({ userId: 1, createdAt: -1 })
// === SEPAY: CAC INDEX MOI, DAM BAO MA DON VA MA GIAO DICH KHONG BI TRUNG ===
db.orders.createIndex({ code: 1 }, { unique: true, sparse: true })
db.webhook_logs.createIndex({ transactionId: 1 }, { unique: true })
// Các collection mới (brands, coupons, inventory_logs, notifications, refunds, return_requests, reviews,
// wishlists, conversations, chat_messages, banners, campaigns, activity_logs, shipping_settings, shipping_rules,
// email_verifications) do Mongoose tự tạo khi backend chạy. Index chính: xem database/use-case-migration.js.
