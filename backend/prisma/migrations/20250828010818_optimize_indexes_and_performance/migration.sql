-- CreateIndex
CREATE INDEX "appointments_appointmentDate_status_idx" ON "public"."appointments"("appointmentDate", "status");

-- CreateIndex
CREATE INDEX "appointments_staffId_appointmentDate_idx" ON "public"."appointments"("staffId", "appointmentDate");

-- CreateIndex
CREATE INDEX "appointments_userId_status_idx" ON "public"."appointments"("userId", "status");

-- CreateIndex
CREATE INDEX "users_createdAt_idx" ON "public"."users"("createdAt");

-- CreateIndex
CREATE INDEX "users_firstName_lastName_idx" ON "public"."users"("firstName", "lastName");
