import Link from "next/link";
import { Suspense } from "react";
import { InstructorList } from "@/components/public/instructor-list";
import { LoadingBlock } from "@/components/ui/loading-block";
import { PageBanner } from "@/components/ui/page-banner";
import { Section } from "@/components/ui/section";
import { loadDongtanInstructors } from "@/lib/data/public-content";
import { buildPageMetadata, pageTitle } from "@/lib/metadata";

/** 동탄점 강사진. */
export const metadata = buildPageMetadata({
  title: pageTitle("동탄점 강사진"),
  description: "문해와 사유 동탄점에서 수업하는 강사진을 안내합니다.",
  path: "/sub/abouttch4",
});

async function DongtanInstructors() {
  return <InstructorList instructors={await loadDongtanInstructors()} />;
}

export default function DongtanInstructorsPage() {
  return (
    <>
      <PageBanner
        title="동탄점 강사진"
        description="문해와 사유 동탄점에서 수업하는 강사진을 안내합니다."
      />
      <Section
        eyebrow="DONGTAN"
        title="동탄점 강사진"
        description="전체 강사 명단은 강사진 안내 화면에서 확인할 수 있습니다."
      >
        <Suspense fallback={<LoadingBlock label="강사 정보를 불러오고 있습니다." />}>
          <DongtanInstructors />
        </Suspense>
        <p className="mt-8 text-center">
          <Link
            href="/sub/abouttch1"
            className="text-sm font-bold text-brand hover:underline"
          >
            전체 강사진 보기
          </Link>
        </p>
      </Section>
    </>
  );
}
