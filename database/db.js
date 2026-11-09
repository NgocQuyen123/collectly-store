// Copy toàn bộ file này, dán vào tab mongosh trong Compass rồi Enter.
// Giống CREATE TABLE: khai báo sẵn các trường, kiểu dữ liệu, trường bắt buộc.
// Collection đã tồn tại thì báo "already exists", bỏ qua được.

use("collectly-store")

db.createCollection("categories", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["name", "slug"],
            properties: {
                name: { bsonType: "string" },
                slug: { bsonType: "string" },
                parentId: { bsonType: ["objectId", "null"] },
                image: { bsonType: "string" },
                order: { bsonType: "number" }
            }
        }
    }
})

db.createCollection("products", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["name", "slug", "categoryId", "variants"],
            properties: {
                name: { bsonType: "string" },
                slug: { bsonType: "string" },
                categoryId: { bsonType: "objectId" },
                description: { bsonType: "string" },
                images: { bsonType: "array" },
                specs: { bsonType: "object" },
                isActive: { bsonType: "bool" },
                createdAt: { bsonType: "date" },
                variants: {
                    bsonType: "array",
                    minItems: 1,
                    items: {
                        bsonType: "object",
                        required: ["sku", "price", "stock"],
                        properties: {
                            sku: { bsonType: "string" },
                            color: { bsonType: "string" },
                            storage: { bsonType: "string" },
                            price: { bsonType: "number", minimum: 0 },
                            stock: { bsonType: "number", minimum: 0 }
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
            required: ["name", "email", "role"],
            properties: {
                name: { bsonType: "string" },
                email: { bsonType: "string" },
                passwordHash: { bsonType: "string" },
                phone: { bsonType: "string" },
                role: { enum: ["customer", "admin"] },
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
                status: { enum: ["pending", "confirmed", "shipping", "delivered", "cancelled"] },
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

db.categories.createIndex({ slug: 1 }, { unique: true })
db.products.createIndex({ slug: 1 }, { unique: true })
db.products.createIndex({ categoryId: 1 })
db.users.createIndex({ email: 1 }, { unique: true })
db.carts.createIndex({ userId: 1 }, { unique: true })
db.orders.createIndex({ userId: 1, createdAt: -1 })