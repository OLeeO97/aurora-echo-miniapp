/*
  Warnings:

  - You are about to drop the column `is_starred` on the `cards` table. All the data in the column will be lost.
  - You are about to drop the column `is_starred` on the `ideas` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "cards" DROP COLUMN "is_starred";

-- AlterTable
ALTER TABLE "ideas" DROP COLUMN "is_starred";
