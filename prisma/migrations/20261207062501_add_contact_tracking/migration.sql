-- AlterTable
ALTER TABLE "ConsultationApplication" ADD COLUMN     "contactNote" TEXT,
ADD COLUMN     "contactedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "CourseApplication" ADD COLUMN     "contactNote" TEXT,
ADD COLUMN     "contactedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "EventReservation" ADD COLUMN     "contactNote" TEXT,
ADD COLUMN     "contactedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "InstructorApplication" ADD COLUMN     "contactNote" TEXT,
ADD COLUMN     "contactedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "SmsSubscription" ADD COLUMN     "contactNote" TEXT,
ADD COLUMN     "contactedAt" TIMESTAMP(3);
