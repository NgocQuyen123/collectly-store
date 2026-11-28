// Run once in mongosh against the existing collectly-store database.
// Existing order validation is retained and extended with payment fields.
use("collectly-store")

const ordersInfo = db.getCollectionInfos({ name: "orders" })[0]
if (!ordersInfo) {
    throw new Error('Collection "orders" not found. Run database/db.js first.')
}

const previousValidator = ordersInfo.options.validator || {}
db.runCommand({
    collMod: "orders",
    validator: {
        $and: [
            previousValidator,
            {
                $jsonSchema: {
                    bsonType: "object",
                    properties: {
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
                        manualReviewReason: { bsonType: "string" }
                    }
                }
            }
        ]
    },
    validationLevel: "strict",
    validationAction: "error"
})

if (db.getCollectionInfos({ name: "webhook_logs" }).length === 0) {
    db.createCollection("webhook_logs", {
        validator: {
            $jsonSchema: {
                bsonType: "object",
                required: ["transactionId", "status"],
                properties: {
                    transactionId: { bsonType: "string" },
                    status: { enum: ["processing", "processed", "ignored", "manual_review", "failed"] },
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
}

db.orders.createIndex({ code: 1 }, { unique: true, sparse: true })
db.webhook_logs.createIndex({ transactionId: 1 }, { unique: true })
