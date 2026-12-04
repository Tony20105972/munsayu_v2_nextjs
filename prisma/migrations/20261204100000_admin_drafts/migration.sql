ALTER TABLE "Course" ADD COLUMN "publicationStatus" "NoticePublicationStatus" NOT NULL DEFAULT 'PUBLISHED';
ALTER TABLE "Event" ADD COLUMN "publicationStatus" "NoticePublicationStatus" NOT NULL DEFAULT 'PUBLISHED';
