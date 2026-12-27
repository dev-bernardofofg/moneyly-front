import type {
  FlowLabelAnchor,
  FlowLabelSide,
  IFlowGraph,
  IFlowLayout,
  IFlowLayoutOptions,
  IFlowLink,
  IFlowNode,
  IPlacedLink,
  IPlacedNode,
} from '@/types/routes-accounts.type';
import {
  ABOVE_NODE_GAP,
  ASIDE_NODE_GAP,
  BASE_HEIGHT,
  COMPACT_LEFT_MARGIN,
  COMPACT_NODE_WIDTH,
  COMPACT_RIGHT_MARGIN,
  CROWDED_PITCH,
  LEFT_MARGIN,
  MIN_LINK_THICKNESS,
  MIN_NODE_HEIGHT,
  MIN_SLOT,
  NODE_WIDTH,
  RIGHT_MARGIN,
  SCALE_SEARCH_STEPS,
  STAGGER_OFFSET,
  TOUCH_MIN_SLOT,
} from './money-flow.constant';
import { extraSideHeight, labelBlockHeight, withLabelRoom } from './money-flow-labels.helpers';
import { isLevelAccount } from './money-flow-parts.helpers';

const labelSideOf = (node: IFlowNode, columns: number[], labelsAside: boolean): FlowLabelSide => {
  if (!labelsAside || isLevelAccount(node)) return 'above';
  if (node.column === columns[0]) return 'left';
  if (node.column === columns[columns.length - 1]) return 'right';
  return 'above';
};

const anchorOf = (side: FlowLabelSide, index: number, count: number): FlowLabelAnchor => {
  if (side === 'left') return 'end';
  if (side === 'right') return 'start';
  if (index === 0) return 'start';
  if (index === count - 1) return 'end';
  return 'middle';
};

const thicknessOf = (link: IFlowLink, scale: number): number =>
  Math.max(MIN_LINK_THICKNESS, link.amount * scale);

// A barra comporta as faixas como são desenhadas, com o mínimo de 2 px de cada uma.
const barHeight = (links: IFlowLink[], id: string, scale: number): number => {
  const stack = (end: 'from' | 'to') =>
    links
      .filter((link) => link[end] === id)
      .reduce((total, link) => total + thicknessOf(link, scale), 0);
  return Math.max(MIN_NODE_HEIGHT, stack('from'), stack('to'));
};

// Empilha as faixas de cada nó pela altura da outra ponta: assim não se cruzam dentro dele.
const stackOffsets = (
  links: IFlowLink[],
  nodes: Map<string, IPlacedNode>,
  end: 'from' | 'to',
  scale: number
): Map<string, number> => {
  const other = end === 'from' ? 'to' : 'from';
  const centerOf = (link: IFlowLink) => {
    const node = nodes.get(link[other])!;
    return node.y + node.height / 2;
  };
  const used = new Map<string, number>();
  const offsets = new Map<string, number>();
  for (const link of [...links].sort((a, b) => centerOf(a) - centerOf(b))) {
    const node = nodes.get(link[end])!;
    let top = used.get(node.id);
    if (top === undefined) top = node.y;
    offsets.set(link.id, top);
    used.set(node.id, top + thicknessOf(link, scale));
  }
  return offsets;
};

const placeLinks = (
  links: IFlowLink[],
  nodes: IPlacedNode[],
  nodeWidth: number,
  scale: number
): IPlacedLink[] => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const starts = stackOffsets(links, byId, 'from', scale);
  const stops = stackOffsets(links, byId, 'to', scale);
  return links.map((link) => {
    const x0 = byId.get(link.from)!.x + nodeWidth;
    const x1 = byId.get(link.to)!.x;
    const middle = (x0 + x1) / 2;
    const y0 = starts.get(link.id)!;
    const y1 = stops.get(link.id)!;
    const thickness = thicknessOf(link, scale);
    const curve = (from: number, to: number) =>
      `M${x0},${from}C${middle},${from} ${middle},${to} ${x1},${to}`;
    const bottom = `C${middle},${y1 + thickness} ${middle},${y0 + thickness} ${x0},${y0 + thickness}`;
    const path = `${curve(y0, y1)}V${y1 + thickness}${bottom}Z`;
    const centerPath = curve(y0 + thickness / 2, y1 + thickness / 2);
    return { ...link, path, centerPath, thickness };
  });
};

export const layoutFlow = (graph: IFlowGraph, options: IFlowLayoutOptions): IFlowLayout => {
  if (graph.nodes.length === 0) return { height: BASE_HEIGHT, nodes: [], links: [] };
  const { width, compact, touch, labelsAside } = options;
  // Só as colunas ocupadas: um nível pode não ter a coluna 0.
  const columns = [...new Set(graph.nodes.map((node) => node.column))].sort((a, b) => a - b);
  const groups = columns.map((column) => graph.nodes.filter((node) => node.column === column));
  let nodeWidth = NODE_WIDTH;
  if (compact) nodeWidth = COMPACT_NODE_WIDTH;
  let minSlot = MIN_SLOT;
  if (compact || touch) minSlot = TOUCH_MIN_SLOT;
  let gap = ABOVE_NODE_GAP;
  if (labelsAside) gap = ASIDE_NODE_GAP;
  const sideOf = (node: IFlowNode) => labelSideOf(node, columns, labelsAside);
  const blockOf = (node: IFlowNode) => {
    if (sideOf(node) === 'above') return labelBlockHeight(node, compact);
    return 0;
  };
  const minSlotOf = (node: IFlowNode) => {
    const side = sideOf(node);
    if (side === 'above') return minSlot;
    return minSlot + extraSideHeight(node, side, compact);
  };
  const slotOf = (node: IFlowNode, scale: number) =>
    Math.max(minSlotOf(node), blockOf(node) + barHeight(graph.links, node.id, scale));
  const columnHeight = (group: IFlowNode[], scale: number) =>
    group.reduce((total, node) => total + slotOf(node, scale), (group.length - 1) * gap);

  const sides = graph.nodes.map(sideOf);
  let left = 0;
  let right = 0;
  if (sides.includes('left')) left = compact ? COMPACT_LEFT_MARGIN : LEFT_MARGIN;
  if (sides.includes('right')) right = compact ? COMPACT_RIGHT_MARGIN : RIGHT_MARGIN;
  const span = width - left - right - nodeWidth;
  const crowded = !labelsAside && span / (columns.length - 1) < CROWDED_PITCH;
  const offsetOf = (index: number) => {
    if (crowded) return (index % 2) * STAGGER_OFFSET;
    return 0;
  };

  const height = Math.max(
    BASE_HEIGHT,
    ...groups.map((group, index) => offsetOf(index) + columnHeight(group, 0))
  );
  let scale = 0;
  let above = height / Math.max(...graph.nodes.map((node) => node.amount));
  for (let step = 0; step < SCALE_SEARCH_STEPS; step += 1) {
    const middle = (scale + above) / 2;
    const fits = groups.every(
      (group, index) => offsetOf(index) + columnHeight(group, middle) <= height
    );
    if (fits) scale = middle;
    else above = middle;
  }

  const placed = new Map<string, IPlacedNode>();
  groups.forEach((group, index) => {
    let x = left;
    if (columns.length > 1) x = left + (index / (columns.length - 1)) * span;
    let slotY = (height - columnHeight(group, scale)) / 2;
    if (crowded) slotY = offsetOf(index);
    for (const node of group) {
      const labelSide = sideOf(node);
      const block = blockOf(node);
      const bar = barHeight(graph.links, node.id, scale);
      const slotHeight = slotOf(node, scale);
      let y = slotY + (slotHeight - block - bar) / 2 + block;
      // Escalonado, as barras alinham pelo topo para os nomes ficarem em linhas diferentes.
      if (crowded) y = slotY + block;
      const labelAnchor = anchorOf(labelSide, index, columns.length);
      placed.set(node.id, {
        ...node,
        x,
        y,
        height: bar,
        slotY,
        slotHeight,
        labelSide,
        labelAnchor,
        labelWidth: 0,
        hitX: 0,
        hitWidth: 0,
        hitAreas: [],
      });
      slotY += slotHeight + gap;
    }
  });
  const nodes = withLabelRoom(
    graph.nodes.map((node) => placed.get(node.id)!),
    width,
    nodeWidth,
    compact
  );
  return { height, nodes, links: placeLinks(graph.links, nodes, nodeWidth, scale) };
};
