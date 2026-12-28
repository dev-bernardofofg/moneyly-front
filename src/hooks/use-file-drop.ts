import type { IFileDropOptions } from '@/types/hooks.type';
import { useEffect, useRef, useState } from 'react';

const carriesFiles = (event: DragEvent) => Boolean(event.dataTransfer?.types.includes('Files'));

export const useFileDrop = ({ enabled, onFiles }: IFileDropOptions) => {
  const [count, setCount] = useState<number | null>(null);
  const options = useRef<IFileDropOptions>({ enabled, onFiles });

  // Os ouvintes são assinados uma vez só: reassinar perderia o contador de entradas.
  useEffect(() => {
    options.current = { enabled, onFiles };
  });

  useEffect(() => {
    // dragenter e dragleave disparam a cada elemento atravessado: só zerou quem saiu da janela.
    let entered: EventTarget[] = [];

    const reset = () => {
      entered = [];
      setCount(null);
    };

    const enter = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      entered.push(event.target!);
      setCount(event.dataTransfer!.items.length);
    };

    const over = (event: DragEvent) => {
      if (carriesFiles(event)) event.preventDefault();
    };

    const leave = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      const position = entered.lastIndexOf(event.target!);
      if (position >= 0) entered.splice(position, 1);
      // Elemento removido durante o arrasto nunca dispara dragleave no window.
      entered = entered.filter((target) => (target as Node).isConnected !== false);
      if (entered.length === 0) reset();
    };

    const drop = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      reset();
      const files = Array.from(event.dataTransfer!.files);
      if (options.current.enabled && files.length > 0) options.current.onFiles(files);
    };

    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, []);

  return count;
};
