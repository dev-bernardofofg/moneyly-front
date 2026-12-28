export const GAUGE_TICKS = 44;
export const GAUGE_VIEW_BOX = '0 0 220 180';
export const GAUGE_CENTER = { x: 110, y: 100 } as const;
export const GAUGE_RADIUS = { inner: 76, outer: 96 } as const;
export const GAUGE_STROKE_WIDTH = 4.5;
// Graus no sentido horário a partir das 3h: o vão de 90° do arco fica embaixo.
export const GAUGE_ARC = { start: 135, sweep: 270 } as const;
// Em caracteres: a partir daqui o valor em 10cqw encosta nos traços.
export const GAUGE_LONG_AMOUNT_LENGTH = 13;
export const GAUGE_DECIMALS = 3;
