-- P8 공개 화면 표시 재현용 선택 입력란. 기존 행은 변경하지 않는다.
ALTER TABLE "Instructor" ADD COLUMN "position" TEXT;

ALTER TABLE "Course"
  ADD COLUMN "endDate" TIMESTAMP(3),
  ADD COLUMN "ownerLabel" TEXT,
  ADD COLUMN "detailBody" TEXT;

ALTER TABLE "Event"
  ADD COLUMN "detailBody" TEXT,
  ADD COLUMN "noticeBody" TEXT,
  ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;
