import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cn, mergeRefs } from './utils';

describe('cn', () => {
  it('lets the later Tailwind class win', () => {
    expect(cn('px-2 text-sm', 'px-4')).toBe('text-sm px-4');
  });

  it('drops falsy entries', () => {
    expect(cn('a', false, undefined, 'b')).toBe('a b');
  });
});

describe('mergeRefs', () => {
  it('hands the element to callback and object refs alike', () => {
    const callback = vi.fn();
    const object = createRef<HTMLDivElement>();
    const element = document.createElement('div');

    (mergeRefs(callback, object, undefined) as (value: HTMLDivElement | null) => void)(element);

    expect(callback).toHaveBeenCalledWith(element);
    expect(object.current).toBe(element);
  });
});
