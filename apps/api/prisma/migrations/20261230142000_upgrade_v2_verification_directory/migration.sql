-- CreateEnum
CREATE TYPE "AuthorityRequestStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'INFO_REQUESTED', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- AlterTable
ALTER TABLE "authority_invitations" ADD COLUMN     "invitation_type" TEXT NOT NULL DEFAULT 'DIRECT_INVITE';

-- AlterTable
ALTER TABLE "complaints" ADD COLUMN     "tracking_access_token" TEXT;

-- AlterTable
ALTER TABLE "officers" ADD COLUMN     "constituency" TEXT,
ADD COLUMN     "record_category" TEXT NOT NULL DEFAULT 'ADMINISTRATIVE',
ADD COLUMN     "term_note" TEXT;

-- CreateTable
CREATE TABLE "authority_access_requests" (
    "id" TEXT NOT NULL,
    "intended_email" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "employee_code" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "requested_role_name" TEXT NOT NULL DEFAULT 'AUTHORITY',
    "office_address" TEXT,
    "supporting_doc_path" TEXT,
    "supporting_doc_name" TEXT,
    "remarks" TEXT,
    "admin_remarks" TEXT,
    "verification_status" "AuthorityRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "invitation_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "authority_access_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "authority_access_requests_verification_status_district_id_idx" ON "authority_access_requests"("verification_status", "district_id");

-- CreateIndex
CREATE INDEX "authority_access_requests_intended_email_idx" ON "authority_access_requests"("intended_email");

-- CreateIndex
CREATE UNIQUE INDEX "complaints_tracking_access_token_key" ON "complaints"("tracking_access_token");

-- AddForeignKey
ALTER TABLE "authority_access_requests" ADD CONSTRAINT "authority_access_requests_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authority_access_requests" ADD CONSTRAINT "authority_access_requests_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authority_access_requests" ADD CONSTRAINT "authority_access_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authority_access_requests" ADD CONSTRAINT "authority_access_requests_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "authority_invitations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
