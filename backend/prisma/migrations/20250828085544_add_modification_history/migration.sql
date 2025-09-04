-- CreateTable
CREATE TABLE "public"."modification_history" (
    "id" SERIAL NOT NULL,
    "appointmentId" INTEGER NOT NULL,
    "fieldName" TEXT NOT NULL,
    "oldValue" TEXT,
    "newValue" TEXT,
    "modifierId" INTEGER NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "modification_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "modification_history_appointmentId_idx" ON "public"."modification_history"("appointmentId");

-- CreateIndex
CREATE INDEX "modification_history_modifierId_idx" ON "public"."modification_history"("modifierId");

-- CreateIndex
CREATE INDEX "modification_history_createdAt_idx" ON "public"."modification_history"("createdAt");

-- CreateIndex
CREATE INDEX "modification_history_appointmentId_createdAt_idx" ON "public"."modification_history"("appointmentId", "createdAt");

-- CreateIndex
CREATE INDEX "modification_history_fieldName_idx" ON "public"."modification_history"("fieldName");

-- AddForeignKey
ALTER TABLE "public"."modification_history" ADD CONSTRAINT "modification_history_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "public"."appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."modification_history" ADD CONSTRAINT "modification_history_modifierId_fkey" FOREIGN KEY ("modifierId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
