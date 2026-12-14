-- CreateIndex
CREATE INDEX "Attempt_contentId_status_submittedAt_idx" ON "Attempt"("contentId", "status", "submittedAt");

-- CreateIndex
CREATE INDEX "VocabReview_vocabItemId_idx" ON "VocabReview"("vocabItemId");
