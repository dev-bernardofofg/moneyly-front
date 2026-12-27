const EXIT_SECONDS = 0.12;

export const SWAP_FADE_INITIAL = { opacity: 0, y: 8 };
export const SWAP_FADE_ENTER = {
  opacity: 1,
  y: 0,
  transition: { duration: 0.25, ease: 'easeOut' },
} as const;
export const SWAP_FADE_LEAVE = {
  opacity: 0,
  y: -4,
  transition: { duration: EXIT_SECONDS, ease: 'easeIn' },
} as const;
// Um quadro a mais que a saída: o motion só começa a animar no quadro seguinte.
export const SWAP_FADE_LEAVE_MS = EXIT_SECONDS * 1000 + 16;
