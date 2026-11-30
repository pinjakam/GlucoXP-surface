CREATE TABLE "carb_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "carbs_grams" DECIMAL(6,2) NOT NULL,
    "meal_type" TEXT NOT NULL,
    "description" TEXT,
    "eaten_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carb_entries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "carb_entries_user_id_eaten_at_idx"
ON "carb_entries"("user_id", "eaten_at" DESC);

CREATE TABLE "insulin_settings" (
    "user_id" UUID NOT NULL,
    "icr_grams_per_unit" DECIMAL(6,2),
    "isf_mmol_per_unit" DECIMAL(6,2),
    "target_glucose_mmol" DECIMAL(6,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "insulin_settings_pkey" PRIMARY KEY ("user_id")
);
