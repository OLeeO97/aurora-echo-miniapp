-- CreateTable
CREATE TABLE "user_configs" (
    "user_id" UUID NOT NULL,
    "range_days" INTEGER NOT NULL DEFAULT 90,
    "include_today" BOOLEAN NOT NULL DEFAULT false,
    "dedupe_days" INTEGER NOT NULL DEFAULT 7,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_configs_pkey" PRIMARY KEY ("user_id")
);

-- AddForeignKey
ALTER TABLE "user_configs" ADD CONSTRAINT "user_configs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
