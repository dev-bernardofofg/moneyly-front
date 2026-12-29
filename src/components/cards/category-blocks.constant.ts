import type { IBlockBox } from '@/types/components-cards.type';
import type { IElementSize } from '@/types/hooks.type';

export const CATEGORY_BLOCKS_TITLE = 'Para onde foi';
// Largura sobre altura: o corte dos blocos e o CSS da caixa precisam do mesmo número.
export const CATEGORY_BLOCKS_ASPECT = 1.4;
// Em % da caixa.
export const CATEGORY_BLOCKS_BOX: IBlockBox = { x: 0, y: 0, width: 100, height: 100 };
export const MIN_LABELLED_WIDTH = 30;
export const MIN_LABELLED_HEIGHT = 22;
// Percentual não garante que o texto cabe: o rótulo também é conferido em px, na caixa medida.
// Menor caixa suportada: vale antes da primeira medida e onde não há ResizeObserver.
export const SMALLEST_BOX_SIZE: IElementSize = { width: 210, height: 150 };
// Duas linhas mais o respiro vertical.
export const LABEL_HEIGHT_PX = 47;
// Medidas na fonte do app, para o valor em negrito e o respiro lateral.
export const AMOUNT_CHAR_WIDTH_PX = 7.5;
export const LABEL_PADDING_PX = 18;
export const BELOW_ONE_PERCENT_LABEL = '<1%';
// Do maior valor para o menor. O texto muda junto com a opacidade: o meio da escala só passa em AA com texto escuro nos dois temas.
export const CATEGORY_BLOCK_TONES = [
  'bg-primary-strong text-background',
  'bg-primary-strong/55 text-primary-foreground',
  'bg-primary-strong/32 text-foreground',
  'bg-primary-strong/24 text-foreground',
  'bg-primary-strong/18 text-foreground',
  'bg-primary-strong/12 text-foreground',
];
// Quanto da cor da categoria entra na mistura com o cartão. Acima de 53 o verde de entrada reprova em AA no escuro.
export const CATEGORY_BLOCK_COLOR_PCTS = [52, 44, 37, 31, 25, 20, 15];
export const CATEGORY_BLOCK_COLOR_TEXT = 'text-foreground';
