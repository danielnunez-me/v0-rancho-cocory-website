-- Soft delete support for CMS / CRM deletable records
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "MediaFile" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Reservation" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "ContactMessage" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "SiteNotice" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "User_deletedAt_idx" ON "User"("deletedAt");
CREATE INDEX IF NOT EXISTS "MediaFile_deletedAt_idx" ON "MediaFile"("deletedAt");
CREATE INDEX IF NOT EXISTS "MediaFile_url_idx" ON "MediaFile"("url");
CREATE INDEX IF NOT EXISTS "Reservation_deletedAt_idx" ON "Reservation"("deletedAt");
CREATE INDEX IF NOT EXISTS "Payment_deletedAt_idx" ON "Payment"("deletedAt");
CREATE INDEX IF NOT EXISTS "ContactMessage_deletedAt_idx" ON "ContactMessage"("deletedAt");
CREATE INDEX IF NOT EXISTS "SiteNotice_deletedAt_idx" ON "SiteNotice"("deletedAt");
