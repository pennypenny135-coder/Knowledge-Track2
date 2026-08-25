import type {
  KnowledgeBase,
  KnowledgeNode,
  Learner,
  ProgressRecord,
  DashboardStats,
  ChapterCompletion,
} from './types';

export const statisticsService = {
  getDashboardStats(
    knowledgeBases: KnowledgeBase[],
    knowledgeNodes: KnowledgeNode[],
    learners: Learner[],
    progressRecords: ProgressRecord[],
    selectedKbId?: string
  ): DashboardStats {
    const base: DashboardStats = {
      totalKnowledgeBases: knowledgeBases.length,
      totalNodes: knowledgeNodes.filter((n) => n.level > 0).length,
      totalLearners: learners.length,
    };

    if (!selectedKbId) return base;

    const kb = knowledgeBases.find((x) => x.id === selectedKbId);
    if (!kb) return base;

    const kbNodes = knowledgeNodes.filter(
      (n) => n.knowledgeBaseId === selectedKbId && n.level > 0
    );
    const kbProgress = progressRecords.filter((pr) => pr.knowledgeBaseId === selectedKbId);

    const kbLearnerIds = new Set(
      kbProgress.map((pr) => pr.learnerId)
    );
    const kbLearnerCount = learners.filter((l) => kbLearnerIds.has(l.id)).length;

    const assessedRecords = kbProgress.filter((pr) => pr.score > 0);
    const avgScore =
      assessedRecords.length > 0
        ? assessedRecords.reduce((sum, pr) => sum + pr.score, 0) / assessedRecords.length
        : 0;

    const totalPossible = kbNodes.length * Math.max(kbLearnerCount, 1);
    const masteredOrProficient = kbProgress.filter(
      (pr) => pr.status === 'mastered' || pr.status === 'proficient'
    ).length;
    const completionRate = totalPossible > 0 ? (masteredOrProficient / totalPossible) * 100 : 0;

    const needsReviewCount = kbProgress.filter((pr) => pr.status === 'needs-review').length;
    const masteredCount = kbProgress.filter((pr) => pr.status === 'mastered').length;

    const recentUpdates = [...kbProgress]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 10);

    // Chapter completions
    const chapters = knowledgeNodes.filter(
      (n) => n.knowledgeBaseId === selectedKbId && n.level === 1
    );
    const chapterCompletions: ChapterCompletion[] = chapters.map((chapter) => {
      const chapterNodeIds = getAllDescendantIds(chapter.id, knowledgeNodes);
      chapterNodeIds.add(chapter.id);
      const chapterNodes = kbNodes.filter((n) => chapterNodeIds.has(n.id));
      const chapterProgress = kbProgress.filter(
        (pr) => chapterNodeIds.has(pr.knowledgeNodeId) && pr.score > 0
      );
      const chapterAvgScore =
        chapterProgress.length > 0
          ? chapterProgress.reduce((sum, pr) => sum + pr.score, 0) / chapterProgress.length
          : 0;

      return {
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        totalNodes: chapterNodes.length,
        assessedNodes: chapterProgress.length,
        averageScore: chapterAvgScore,
      };
    });

    return {
      ...base,
      kbStats: {
        knowledgeBaseId: selectedKbId,
        knowledgeBaseName: kb.name,
        learnerCount: kbLearnerCount,
        nodeCount: kbNodes.length,
        averageScore: avgScore,
        completionRate,
        needsReviewCount,
        masteredCount,
        recentUpdates,
        chapterCompletions,
      },
    };
  },

  getLearnerStats(
    learnerId: string,
    kbId: string,
    progressRecords: ProgressRecord[],
    knowledgeNodes: KnowledgeNode[]
  ) {
    const records = progressRecords.filter(
      (pr) => pr.learnerId === learnerId && pr.knowledgeBaseId === kbId
    );
    const nodes = knowledgeNodes.filter(
      (n) => n.knowledgeBaseId === kbId && n.level > 0
    );

    const assessedRecords = records.filter((r) => r.score > 0);
    const avgScore =
      assessedRecords.length > 0
        ? assessedRecords.reduce((sum, r) => sum + r.score, 0) / assessedRecords.length
        : 0;

    const totalNodes = nodes.length;
    const assessedCount = records.length;
    const completionPct = totalNodes > 0 ? (assessedCount / totalNodes) * 100 : 0;

    const statusCounts = {
      'not-started': 0,
      learning: 0,
      'needs-review': 0,
      proficient: 0,
      mastered: 0,
    };

    records.forEach((r) => {
      if (r.status in statusCounts) {
        statusCounts[r.status as keyof typeof statusCounts]++;
      }
    });

    const needsReview = records.filter((r) => r.nextReviewAt).filter((r) => {
      const date = new Date(r.nextReviewAt!);
      return date <= new Date();
    });

    return {
      totalNodes,
      assessedCount,
      avgScore,
      completionPct,
      statusCounts,
      needsReviewCount: needsReview.length,
      overdueReviews: needsReview,
    };
  },
};

function getAllDescendantIds(nodeId: string, allNodes: KnowledgeNode[]): Set<string> {
  const ids = new Set<string>();
  const traverse = (id: string) => {
    allNodes.filter((n) => n.parentId === id).forEach((child) => {
      ids.add(child.id);
      traverse(child.id);
    });
  };
  traverse(nodeId);
  return ids;
}
