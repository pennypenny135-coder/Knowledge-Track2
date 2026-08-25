import type { KnowledgeNode } from './types';
import { MAX_BRANCH_LEVEL } from './types';

// ─── Tree Node (UI enriched) ──────────────────────────────────────────────────

export interface TreeNode extends KnowledgeNode {
  children: TreeNode[];
  childCount: number;
}

// ─── Build tree from flat list ────────────────────────────────────────────────

export function buildTree(nodes: KnowledgeNode[]): TreeNode[] {
  const nodeMap = new Map<string, TreeNode>();

  nodes.forEach((n) => {
    nodeMap.set(n.id, { ...n, children: [], childCount: 0 });
  });

  const roots: TreeNode[] = [];

  nodeMap.forEach((treeNode) => {
    if (treeNode.parentId === null) {
      roots.push(treeNode);
    } else {
      const parent = nodeMap.get(treeNode.parentId);
      if (parent) {
        parent.children.push(treeNode);
      }
    }
  });

  // Sort by order
  const sortChildren = (nodes: TreeNode[]): void => {
    nodes.sort((a, b) => a.order - b.order);
    nodes.forEach((n) => {
      sortChildren(n.children);
      n.childCount = countDescendants(n);
    });
  };

  sortChildren(roots);
  return roots;
}

function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, child) => sum + 1 + countDescendants(child), 0);
}

// ─── Flatten tree back to array ───────────────────────────────────────────────

export function flattenTree(roots: TreeNode[]): KnowledgeNode[] {
  const result: KnowledgeNode[] = [];
  const traverse = (node: TreeNode) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { children, childCount, ...nodeData } = node;
    result.push(nodeData);
    children.forEach(traverse);
  };
  roots.forEach(traverse);
  return result;
}

// ─── Get node depth from root ─────────────────────────────────────────────────

export function getNodeLevel(node: KnowledgeNode): number {
  return node.level;
}

// ─── Can add child? ───────────────────────────────────────────────────────────

export function canAddChild(node: KnowledgeNode): boolean {
  return node.level < MAX_BRANCH_LEVEL;
}

// ─── Get breadcrumb path ──────────────────────────────────────────────────────

export function getBreadcrumb(nodeId: string, allNodes: KnowledgeNode[]): KnowledgeNode[] {
  const nodeMap = new Map<string, KnowledgeNode>(allNodes.map((n) => [n.id, n]));
  const path: KnowledgeNode[] = [];
  let current = nodeMap.get(nodeId);
  while (current) {
    path.unshift(current);
    current = current.parentId ? nodeMap.get(current.parentId) : undefined;
  }
  return path;
}

// ─── Get all leaf nodes ───────────────────────────────────────────────────────

export function getLeafNodes(nodes: KnowledgeNode[]): KnowledgeNode[] {
  const parentIds = new Set(nodes.map((n) => n.parentId).filter(Boolean));
  return nodes.filter((n) => !parentIds.has(n.id) && n.level > 0);
}

// ─── Get all non-root nodes for progress tracking ─────────────────────────────

export function getTrackableNodes(nodes: KnowledgeNode[]): KnowledgeNode[] {
  return nodes.filter((n) => n.level > 0);
}

// ─── Get next sibling order ───────────────────────────────────────────────────

export function getNextOrder(siblings: KnowledgeNode[]): number {
  if (siblings.length === 0) return 1;
  return Math.max(...siblings.map((s) => s.order)) + 1;
}

// ─── Find root node ───────────────────────────────────────────────────────────

export function getRootNode(nodes: KnowledgeNode[]): KnowledgeNode | undefined {
  return nodes.find((n) => n.level === 0);
}
