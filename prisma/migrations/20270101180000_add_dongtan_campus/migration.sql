-- 동탄점 지점과 동탄팀을 추가한다. 행 추가만 하며 이미 있으면 건드리지 않는다.
INSERT INTO "Campus" ("id", "name", "createdAt", "updatedAt")
VALUES ('campus-dongtan', '동탄점', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

INSERT INTO "InstructorTeam" ("id", "name", "createdAt", "updatedAt")
VALUES ('team-dongtan', '동탄팀', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
