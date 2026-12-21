// Chạy MỘT LẦN trong mongosh (Compass) trên database collectly-store đã có dữ liệu,
// TRƯỚC khi chạy backend phiên bản đủ 41 use case.
// - Mở rộng validator: role "staff", trạng thái đơn mới (awaiting_payment, awaiting_pickup, returning, returned).
// - Chuyển dữ liệu đơn cũ sang trạng thái mới, đánh dấu đơn cũ chưa trừ kho (stockReserved = false).
// - Tạo index cho các collection mới. Chạy lại nhiều lần vẫn an toàn.
use("collectly-store")

const ORDER_STATUSES = [
    "awaiting_payment", "pending", "confirmed", "awaiting_pickup",
    "shipping", "delivered", "returning", "returned", "cancelled"
]

// ---------- users ----------
db.runCommand({
    collMod: "users",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["name", "role"],
            properties: {
                name: { bsonType: "string" },
                email: { bsonType: "string" },
                username: { bsonType: "string" },
                passwordHash: { bsonType: "string" },
                phone: { bsonType: "string" },
                avatar: { bsonType: "string" },
                role: { enum: ["customer", "staff", "admin"] },
                permissions: { bsonType: "array", items: { bsonType: "string" } },
                status: { enum: ["active", "locked"] },
                emailVerified: { bsonType: "bool" },
                failedLoginAttempts: { bsonType: "number", minimum: 0 },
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
    },
    validationLevel: "moderate"
})
// Tài khoản cũ: coi như đã xác thực email, đang hoạt động.
db.users.updateMany({ status: { $exists: false } }, { $set: { status: "active" } })

// ---------- orders ----------
db.runCommand({
    collMod: "orders",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["userId", "items", "shippingAddress", "totalPrice", "status"],
            properties: {
                userId: { bsonType: "objectId" },
                totalPrice: { bsonType: "number", minimum: 0 },
                subtotal: { bsonType: "number", minimum: 0 },
                discount: { bsonType: "number", minimum: 0 },
                shippingFee: { bsonType: "number", minimum: 0 },
                paymentMethod: { enum: ["cod", "bank"] },
                status: { enum: ORDER_STATUSES },
                paymentStatus: { enum: ["pending", "paid", "expired"] },
                code: { bsonType: "string" },
                receivedAmount: { bsonType: "number", minimum: 0 },
                manualReview: { bsonType: "bool" },
                stockReserved: { bsonType: "bool" },
                statusHistory: { bsonType: "array" },
                shipment: { bsonType: "object" },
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
                            price: { bsonType: "number", minimum: 0 },
                            quantity: { bsonType: "number", minimum: 1 }
                        }
                    }
                }
            }
        }
    },
    validationLevel: "moderate"
})

// Đơn cũ chưa từng trừ tồn kho → huỷ/hoàn không được cộng lại kho.
db.orders.updateMany({ stockReserved: { $exists: false } }, { $set: { stockReserved: false } })
// Chuyển khoản chưa trả, còn hạn → "Chờ thanh toán".
db.orders.updateMany(
    { paymentMethod: "bank", paymentStatus: "pending", status: "pending" },
    { $set: { status: "awaiting_payment" } }
)
// Đã hết hạn thanh toán → huỷ.
db.orders.updateMany(
    { paymentStatus: "expired", status: { $in: ["pending", "awaiting_payment"] } },
    { $set: { status: "cancelled", cancelledBy: "system", cancelReason: "Quá hạn thanh toán", cancelledAt: new Date() } }
)

// ---------- webhook_logs: thêm kết quả đối soát ----------
db.runCommand({
    collMod: "webhook_logs",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["transactionId", "status"],
            properties: {
                transactionId: { bsonType: "string" },
                status: { enum: ["processing", "processed", "ignored", "manual_review", "failed"] },
                matchStatus: { enum: ["matched", "underpaid", "overpaid", "late", "unmatched"] },
                amount: { bsonType: "number" }
            }
        }
    },
    validationLevel: "moderate"
})

// ---------- Index (backend cũng tự tạo khi khởi động) ----------
db.orders.createIndex({ status: 1, createdAt: -1 })
db.orders.createIndex({ "shipment.trackingCode": 1 }, { sparse: true })
db.orders.createIndex({ "items.productId": 1, status: 1 })
db.products.createIndex({ name: "text", description: "text" }, { weights: { name: 5, description: 1 }, default_language: "none" })
db.products.createIndex({ brandId: 1 })
db.brands.createIndex({ slug: 1 }, { unique: true })
db.coupons.createIndex({ code: 1 }, { unique: true })
db.coupon_usages.createIndex({ orderId: 1 })
db.inventory_logs.createIndex({ productId: 1, createdAt: -1 })
db.notifications.createIndex({ userId: 1, createdAt: -1 })
db.refunds.createIndex({ transactionId: 1 }, { unique: true, sparse: true })
db.refunds.createIndex({ returnRequestId: 1 }, { unique: true, sparse: true })
db.return_requests.createIndex({ orderId: 1 })
db.return_requests.createIndex({ activeOrderId: 1 }, { unique: true, sparse: true })
db.reviews.createIndex({ productId: 1, userId: 1 }, { unique: true })
db.wishlists.createIndex({ userId: 1 }, { unique: true })
db.conversations.createIndex({ userId: 1 }, { unique: true })
db.chat_messages.createIndex({ conversationId: 1, createdAt: -1 })
db.email_verifications.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
db.activity_logs.createIndex({ createdAt: -1 })

print("Đã cập nhật xong database cho bản đủ 41 use case.")
