import type { CheckInStage } from '@/types/routes-check-in.type';

export const CHECK_IN_STEPS = ['Enviar extratos', 'Revisar exceções', 'Confirmar'] as const;

export const STAGE_STEP: Record<CheckInStage, number> = {
  upload: 1,
  review: 2,
  summary: 3,
  done: 3,
};

export const STAGE_HINT: Record<CheckInStage, string> = {
  upload: 'envie os extratos',
  review: 'revise as exceções',
  summary: 'revise e confirme',
  done: 'check-in concluído',
};
