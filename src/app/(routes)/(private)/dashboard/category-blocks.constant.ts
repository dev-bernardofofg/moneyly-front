import type { IBlockBox } from '@/types/routes-dashboard.type';

export const CATEGORY_BLOCKS_TITLE = 'Para onde foi';
// Largura sobre altura: o corte dos blocos e o CSS da caixa precisam do mesmo número.
export const CATEGORY_BLOCKS_ASPECT = 1.4;
// Em % da caixa.
export const CATEGORY_BLOCKS_BOX: IBlockBox = { x: 0, y: 0, width: 100, height: 100 };
export const MIN_LABELLED_WIDTH = 30;
export const MIN_LABELLED_HEIGHT = 22;
// O texto muda junto com a opacidade: o meio da escala só passa em AA com texto escuro nos dois temas.
export const CATEGORY_BLOCK_TONES = [
  'bg-primary-strong text-background',
  'bg-primary-strong/55 text-primary-foreground',
  'bg-primary-strong/32 text-foreground',
  'bg-primary-strong/24 text-foreground',
  'bg-primary-strong/18 text-foreground',
  'bg-primary-strong/12 text-foreground',
];
