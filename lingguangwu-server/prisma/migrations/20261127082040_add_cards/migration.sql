-- CreateEnum
CREATE TYPE "CardStyle" AS ENUM ('cream', 'brown', 'apricot');

-- CreateTable
CREATE TABLE "cards" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "card_date" DATE NOT NULL,
    "card_style" "CardStyle" NOT NULL DEFAULT 'cream',
    "is_starred" BOOLEAN NOT NULL DEFAULT false,
    "last_review_date" DATE,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "cards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cards_user_id_deleted_at_card_date_idx" ON "cards"("user_id", "deleted_at", "card_date" DESC);

-- AddForeignKey
ALTER TABLE "cards" ADD CONSTRAINT "cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
