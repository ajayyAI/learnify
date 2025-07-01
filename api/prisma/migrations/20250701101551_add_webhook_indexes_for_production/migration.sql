-- CreateIndex
CREATE INDEX "webhook_event_status_attempts_lastAttemptAt_idx" ON "webhook_event"("status", "attempts", "lastAttemptAt");

-- CreateIndex
CREATE INDEX "webhook_event_receivedAt_idx" ON "webhook_event"("receivedAt");

-- CreateIndex
CREATE INDEX "webhook_event_createdAt_idx" ON "webhook_event"("createdAt");
