-- 기존 예약은 지우거나 추정하지 않는다. NULL은 이전 연락처 확인 방식으로 처리한다.
ALTER TABLE "EventReservation" ADD COLUMN "studentName" TEXT;
CREATE INDEX "EventReservation_studentName_phone_idx" ON "EventReservation"("studentName", "phone");
