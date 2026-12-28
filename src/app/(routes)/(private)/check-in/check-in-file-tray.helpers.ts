import type { ICheckInFile, ICheckInTrayItem } from '@/types/routes-check-in.type';

// Só entra o arquivo que ainda não virou linhas na tela. A leitura é em série: o primeiro
// "previewing" é o que está sendo lido.
export const trayFiles = (files: ICheckInFile[]): ICheckInTrayItem[] => {
  const reading = files.find((file) => file.status === 'previewing');
  return files.flatMap((file): ICheckInTrayItem[] => {
    if (file.status === 'needsAccount') return [{ file, state: 'needsAccount' }];
    if (file.status === 'failed') return [{ file, state: 'failed' }];
    if (file.status !== 'previewing') return [];
    if (file === reading) return [{ file, state: 'reading' }];
    return [{ file, state: 'queued' }];
  });
};
