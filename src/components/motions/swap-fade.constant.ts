export const SWAP_FADE_CLASS =
  'transition-[opacity,translate] duration-250 ease-[ease-out] starting:opacity-0 motion-safe:starting:translate-y-2';
export const SWAP_FADE_LEAVING_CLASS =
  'opacity-0 duration-120 ease-[ease-in] motion-safe:-translate-y-1';
// Um quadro a mais que a saída (duration-120): a transição só começa no quadro seguinte.
export const SWAP_FADE_LEAVE_MS = 136;
