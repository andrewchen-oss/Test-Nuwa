/**
 * [INPUT]: 依赖 @tanstack/react-router, @/hooks/use-research,
 *          @/components/research/research-report, @/components/research/research-feedback,
 *          @/components/ui (Section, Container, Spinner, EmptyState)
 * [OUTPUT]: 对外提供 /_authenticated/research/$researchId 路由 (公开可分享的研究详情)
 * [POS]: routes/_authenticated/research 的详情页, 全宽报告渲染, 复用 ResearchReportView, 含 thumbs-up 反馈
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { createFileRoute } from "@tanstack/react-router";
import { Section } from "@/components/ui/layout/section";
import { Container } from "@/components/ui/layout/container";
import { Spinner } from "@/components/ui/feedback/spinner";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ResearchReportView } from "@/components/research/research-report";
import { ResearchFeedback } from "@/components/research/research-feedback";
import { useResearchDetail, useThumbsUp } from "@/hooks/use-research";

export const Route = createFileRoute("/_authenticated/research/$researchId")({
  component: ResearchDetailPage,
});

function ResearchDetailPage() {
  const { researchId } = Route.useParams();
  const { data, isLoading } = useResearchDetail(researchId);
  const thumbsUp = useThumbsUp();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!data) {
    return <EmptyState title="未找到研究记录" />;
  }

  return (
    <Section spacing="sm">
      <Container size="prose">
        <div className="flex justify-end mb-4">
          <ResearchFeedback
            researchId={researchId}
            isCached={false}
            isStreaming={false}
            onThumbsUp={(id) => thumbsUp.mutate(id)}
          />
        </div>
        <ResearchReportView
          report={data.report}
          sources={data.sources ?? []}
          isStreaming={false}
          error={data.error}
        />
      </Container>
    </Section>
  );
}
