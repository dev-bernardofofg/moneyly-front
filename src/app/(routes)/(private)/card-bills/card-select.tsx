'use client';

import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CardSelectProps } from '@/types/routes-card-bills.type';
import { CARD_SELECT_ID } from './card-bills.constant';

export const CardSelect = ({ cards, value, onChange }: CardSelectProps) => (
  <div className="flex flex-wrap items-center gap-2">
    <Label htmlFor={CARD_SELECT_ID}>Cartão</Label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={CARD_SELECT_ID} className="w-64 max-w-full">
        <SelectValue>{cards.find((card) => card.id === value)?.name}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {cards.map((card) => (
          <SelectItem key={card.id} value={card.id}>
            {card.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);
