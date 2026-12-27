import { useCallback, useState } from 'react';
import type { IUseDisclosureReturn } from '@/types/hooks.type';

export const useDisclosure = (initialState = false): IUseDisclosureReturn => {
  const [isOpen, setIsOpen] = useState(initialState);

  const onOpen = useCallback(() => setIsOpen(true), []);
  const onClose = useCallback(() => setIsOpen(false), []);
  const onToggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return {
    isOpen,
    onOpen,
    onClose,
    onToggle,
  };
};
