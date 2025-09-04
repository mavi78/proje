-- CreateTable
CREATE TABLE "public"."notification_preferences" (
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

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_userId_key" ON "public"."notification_preferences"("userId");

-- CreateIndex
CREATE INDEX "notification_preferences_userId_idx" ON "public"."notification_preferences"("userId");

-- AddForeignKey
ALTER TABLE "public"."notification_preferences" ADD CONSTRAINT "notification_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
