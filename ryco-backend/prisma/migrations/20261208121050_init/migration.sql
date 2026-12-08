-- CreateTable
CREATE TABLE "samples" (
    "id" TEXT NOT NULL,
    "buyer_name" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "postal_code" TEXT NOT NULL,
    "shipping_address" TEXT NOT NULL,
    "courier_service" TEXT NOT NULL,
    "tracking_awb" TEXT NOT NULL,
    "commodity" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "sample_weight" TEXT NOT NULL,
    "weight_grams" INTEGER NOT NULL,
    "requires_coa" BOOLEAN NOT NULL DEFAULT true,
    "packaging_type" TEXT NOT NULL,
    "dispatch_notes" TEXT NOT NULL,
    "request_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending Review',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "samples_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "samples_tracking_awb_key" ON "samples"("tracking_awb");

-- CreateIndex
CREATE INDEX "samples_status_idx" ON "samples"("status");

-- CreateIndex
CREATE INDEX "samples_commodity_idx" ON "samples"("commodity");

-- CreateIndex
CREATE INDEX "samples_country_idx" ON "samples"("country");
