'use client';

import { createContext, useContext } from 'react';
import type { RowActionsLayout } from '@/types/components-clickable.type';

const RowActionsLayoutContext = createContext<RowActionsLayout>('icons');

export const RowActionsLayoutProvider = RowActionsLayoutContext.Provider;

export const useRowActionsLayout = () => useContext(RowActionsLayoutContext);
