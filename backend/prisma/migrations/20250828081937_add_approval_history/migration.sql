-- CreateTable
CREATE TABLE "public"."approval_history" (
    "id" SERIAL NOT NULL,
    "appointmentId" INTEGER NOT NULL,
    "previousStatus" "public"."AppointmentStatus" NOT NULL,
    "newStatus" "public"."AppointmentStatus" NOT NULL,
    "approverId" INTEGER NOT NULL,
    "reason" TEXT,
    "conflictOverridden" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "approval_history_appointmentId_idx" ON "public"."approval_history"("appointmentId");

-- CreateIndex
CREATE INDEX "approval_history_approverId_idx" ON "public"."approval_history"("approverId");

-- CreateIndex
CREATE INDEX "approval_history_createdAt_idx" ON "public"."approval_history"("createdAt");

-- CreateIndex
CREATE INDEX "approval_history_appointmentId_createdAt_idx" ON "public"."approval_history"("appointmentId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."approval_history" ADD CONSTRAINT "approval_history_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "public"."appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."approval_history" ADD CONSTRAINT "approval_history_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
