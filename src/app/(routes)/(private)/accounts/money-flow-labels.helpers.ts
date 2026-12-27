import type {
  FlowLabelAnchor,
  FlowLabelSide,
  IFlowLabelBox,
  IFlowNode,
  IFlowRect,
  IPlacedNode,
} from '@/types/routes-accounts.type';
import {
  BAR_TOUCH_PADDING,
  LABEL_CLEARANCE,
  LABEL_GAP,
  LABEL_LINE_HEIGHT,
  LABEL_OFFSET,
  MIN_TOUCH_WIDTH,
  SIDE_LABEL_HALF_HEIGHT,
  SIDE_LABEL_LINES,
} from './money-flow.constant';
import { hasRemovedLine, textWidth } from './money-flow-chart.helpers';
import { isLevelAccount } from './money-flow-parts.helpers';

const labelLines = (node: IFlowNode, side: FlowLabelSide, compact: boolean): number => {
  let lines = 1;
  if (hasRemovedLine(node, side, compact)) lines += 1;
  if (node.showAmount) lines += 1;
  return lines;
};

export const labelBlockHeight = (node: IFlowNode, compact: boolean): number =>
  labelLines(node, 'above', compact) * LABEL_LINE_HEIGHT + LABEL_GAP;

// Ao lado da barra: as linhas além das duas (nome e valor) que o meio dela já comporta.
export const extraSideHeight = (node: IFlowNode, side: FlowLabelSide, compact: boolean): number =>
  Math.max(0, labelLines(node, side, compact) - SIDE_LABEL_LINES) * LABEL_LINE_HEIGHT;

const horizontalShare = (anchor: FlowLabelAnchor) => {
  if (anchor === 'start') return { left: 0, right: 1 };
  if (anchor === 'end') return { left: 1, right: 0 };
  return { left: 0.5, right: 0.5 };
};

export const labelAnchorX = (node: IPlacedNode, nodeWidth: number): number => {
  if (node.labelSide === 'left') return node.x - LABEL_OFFSET;
  if (node.labelSide === 'right') return node.x + nodeWidth + LABEL_OFFSET;
  if (node.labelAnchor === 'start') return node.x;
  if (node.labelAnchor === 'end') return node.x + nodeWidth;
  return node.x + nodeWidth / 2;
};

const boxOf = (node: IPlacedNode, nodeWidth: number, compact: boolean): IFlowLabelBox => {
  const anchorX = labelAnchorX(node, nodeWidth);
  if (node.labelSide === 'above') {
    return { node, anchorX, top: node.y - labelBlockHeight(node, compact), bottom: node.y };
  }
  const center = node.y + node.height / 2;
  const half = SIDE_LABEL_HALF_HEIGHT + extraSideHeight(node, node.labelSide, compact) / 2;
  return { node, anchorX, top: center - half, bottom: center + half };
};

const overlaps = (top: number, bottom: number, other: IFlowLabelBox): boolean =>
  top < other.bottom && other.top < bottom;

// Largura que o nome sobre a barra pode usar sem passar por cima de outro nome ou de outra barra.
const roomAbove = (
  box: IFlowLabelBox,
  boxes: IFlowLabelBox[],
  width: number,
  nodeWidth: number,
  compact: boolean
): number => {
  const share = horizontalShare(box.node.labelAnchor);
  const limits = [width];
  const limit = (distance: number, parts: number) => {
    if (parts > 0) limits.push((distance - LABEL_CLEARANCE) / parts);
  };
  if (share.left > 0) limits.push(box.anchorX / share.left);
  if (share.right > 0) limits.push((width - box.anchorX) / share.right);

  for (const other of boxes) {
    const { node } = other;
    if (node.column === box.node.column) continue;
    const isRight = node.x > box.node.x;
    let toward = share.left;
    if (isRight) toward = share.right;

    if (node.labelSide === 'above' && overlaps(box.top, box.bottom, other)) {
      const otherShare = horizontalShare(node.labelAnchor);
      let back = otherShare.right;
      if (isRight) back = otherShare.left;
      // Metade para cada um; o que o vizinho não usar fica para este.
      const distance = Math.abs(other.anchorX - box.anchorX);
      const spare = distance - back * textWidth(node, compact);
      if (toward > 0) {
        const even = (distance - LABEL_CLEARANCE) / (toward + back);
        limits.push(Math.max(even, (spare - LABEL_CLEARANCE) / toward));
      }
    }

    let edge = node.x + nodeWidth;
    if (isRight) edge = node.x;
    const barHit = box.top < node.y + node.height && node.y < box.bottom;
    // Nome ao lado ocupa da barra até a borda do gráfico.
    const sideHit = node.labelSide !== 'above' && overlaps(box.top, box.bottom, other);
    if (barHit || sideHit) limit(Math.abs(edge - box.anchorX), toward);
  }
  return Math.max(0, Math.min(...limits));
};

// Faixa horizontal de cada coluna, até o meio do caminho para a vizinha: os alvos não se cruzam.
const columnBand = (node: IPlacedNode, nodes: IPlacedNode[], width: number, nodeWidth: number) => {
  let left = 0;
  let right = width;
  for (const other of nodes) {
    const middle = (node.x + other.x + nodeWidth) / 2;
    if (other.x < node.x) left = Math.max(left, middle);
    if (other.x > node.x) right = Math.min(right, middle);
  }
  return { left, right };
};

// Área de toque: o nome e a barra, sem invadir a coluna ao lado.
const hitSpan = (
  box: IFlowLabelBox,
  nodes: IPlacedNode[],
  labelWidth: number,
  width: number,
  nodeWidth: number,
  compact: boolean
) => {
  const { node, anchorX } = box;
  if (node.labelSide === 'left') return { hitX: 0, hitWidth: node.x + nodeWidth };
  if (node.labelSide === 'right') return { hitX: node.x, hitWidth: width - node.x };
  const share = horizontalShare(node.labelAnchor);
  const used = Math.min(labelWidth, textWidth(node, compact));
  let from = Math.min(anchorX - used * share.left, node.x - LABEL_CLEARANCE);
  let to = Math.max(anchorX + used * share.right, node.x + nodeWidth + LABEL_CLEARANCE);
  const missing = Math.max(0, MIN_TOUCH_WIDTH - (to - from));
  from -= missing * share.left;
  to += missing * share.right;
  const band = columnBand(node, nodes, width, nodeWidth);
  const hitX = Math.max(band.left, from);
  return { hitX, hitWidth: Math.min(band.right, to) - hitX };
};

// Nome sobre a barra: as faixas saem do lado dela, então o alvo é o nome e uma tira na barra.
const hitAreasOf = (
  node: IPlacedNode,
  span: Pick<IPlacedNode, 'hitX' | 'hitWidth'>,
  nodeWidth: number
): IFlowRect[] => {
  // A conta do próprio nível não é botão.
  if (isLevelAccount(node)) return [];
  const slot = { x: span.hitX, y: node.slotY, width: span.hitWidth, height: node.slotHeight };
  if (node.labelSide !== 'above') return [slot];
  const label = { ...slot, height: node.y - node.slotY };
  const bar = {
    x: node.x - BAR_TOUCH_PADDING,
    y: node.y,
    width: nodeWidth + BAR_TOUCH_PADDING * 2,
    height: node.slotY + node.slotHeight - node.y,
  };
  return [label, bar];
};

export const withLabelRoom = (
  nodes: IPlacedNode[],
  width: number,
  nodeWidth: number,
  compact: boolean
): IPlacedNode[] => {
  const boxes = nodes.map((node) => boxOf(node, nodeWidth, compact));
  return boxes.map((box) => {
    const { node, anchorX } = box;
    let labelWidth = roomAbove(box, boxes, width, nodeWidth, compact);
    if (node.labelSide === 'left') labelWidth = Math.max(0, anchorX);
    if (node.labelSide === 'right') labelWidth = Math.max(0, width - anchorX);
    const hit = hitSpan(box, nodes, labelWidth, width, nodeWidth, compact);
    const hitAreas = hitAreasOf(node, hit, nodeWidth);
    return { ...node, ...hit, hitAreas, labelWidth };
  });
};
