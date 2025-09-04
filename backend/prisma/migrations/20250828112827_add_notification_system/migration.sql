/*
  Warnings:

  - You are about to drop the column `appointmentCancelled` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `appointmentConfirmed` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `appointmentCreated` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `appointmentReminder` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `appointmentRescheduled` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `emailEnabled` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `paymentReceived` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `reviewSubmitted` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `smsEnabled` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `systemMaintenance` on the `notification_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `websocketEnabled` on the `notification_preferences` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,channel]` on the table `notification_preferences` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `channel` to the `notification_preferences` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."NotificationChannel" AS ENUM ('WEBSOCKET', 'EMAIL', 'SMS');

-- DropIndex
DROP INDEX "public"."notification_preferences_userId_key";

-- AlterTable
ALTER TABLE "public"."notification_preferences" DROP COLUMN "appointmentCancelled",
DROP COLUMN "appointmentConfirmed",
DROP COLUMN "appointmentCreated",
DROP COLUMN "appointmentReminder",
DROP COLUMN "appointmentRescheduled",
DROP COLUMN "emailEnabled",
DROP COLUMN "paymentReceived",
DROP COLUMN "reviewSubmitted",
DROP COLUMN "smsEnabled",
DROP COLUMN "systemMaintenance",
DROP COLUMN "websocketEnabled",
ADD COLUMN     "appointmentCancellations" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "appointmentConfirmations" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "appointmentReminders" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "channel" "public"."NotificationChannel" NOT NULL,
ADD COLUMN     "enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "marketingMessages" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "systemAnnouncements" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "public"."legacy_notification_preferences" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "websocketEnabled" BOOLEAN NOT NULL DEFAULT true,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT true,
    "smsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "appointmentCreated" JSONB NOT NULL DEFAULT '{"websocket": true, "email": true, "sms": false}',
    "appointmentConfirmed" JSONB NOT NULL DEFAULT '{"websocket": true, "email": true, "sms": false}',
    "appointmentCancelled" JSONB NOT NULL DEFAULT '{"websocket": true, "email": true, "sms": true}',
    "appointmentRescheduled" JSONB NOT NULL DEFAULT '{"websocket": true, "email": true, "sms": true}',
    "appointmentReminder" JSONB NOT NULL DEFAULT '{"websocket": true, "email": true, "sms": true}',
    "paymentReceived" JSONB NOT NULL DEFAULT '{"websocket": true, "email": true, "sms": false}',
    "reviewSubmitted" JSONB NOT NULL DEFAULT '{"websocket": true, "email": false, "sms": false}',
    "systemMaintenance" JSONB NOT NULL DEFAULT '{"websocket": true, "email": true, "sms": false}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "legacy_notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "legacy_notification_preferences_userId_key" ON "public"."legacy_notification_preferences"("userId");

-- CreateIndex
CREATE INDEX "legacy_notification_preferences_userId_idx" ON "public"."legacy_notification_preferences"("userId");

-- CreateIndex
CREATE INDEX "notification_preferences_channel_idx" ON "public"."notification_preferences"("channel");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_userId_channel_key" ON "public"."notification_preferences"("userId", "channel");

-- AddForeignKey
ALTER TABLE "public"."legacy_notification_preferences" ADD CONSTRAINT "legacy_notification_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
