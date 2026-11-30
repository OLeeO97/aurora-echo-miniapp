-- CreateTable
CREATE TABLE "daily_groups" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "group_date" DATE NOT NULL,
    "card_ids" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_groups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_groups_user_id_group_date_key" ON "daily_groups"("user_id", "group_date");

-- AddForeignKey
ALTER TABLE "daily_groups" ADD CONSTRAINT "daily_groups_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
