import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TagsField } from './tags-field';
import type { ITagsFieldFixtureProps } from '@/types/components-forms.type';

const onSubmit = vi.fn();

const Field = ({ initial }: ITagsFieldFixtureProps) => {
  const [tags, setTags] = useState(initial);
  const [text, setText] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label htmlFor="tags">Tags</label>
      <TagsField id="tags" value={tags} onChange={setTags} text={text} onTextChange={setText} />
    </form>
  );
};

const input = () => screen.getByLabelText('Tags');
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const tags = () => screen.queryAllByRole('listitem').map((item) => item.textContent);

afterEach(() => {
  cleanup();
  onSubmit.mockClear();
});

describe('TagsField', () => {
  it('adds the text with Enter without submitting the form', () => {
    render(<Field initial={[]} />);

    type('Viagem');
    const notPrevented = fireEvent.keyDown(input(), { key: 'Enter' });

    expect(notPrevented).toBe(false);
    expect(tags()).toEqual(['viagem']);
    expect(input()).toHaveValue('');
  });

  it('lets Enter submit when there is no text', () => {
    render(<Field initial={[]} />);

    expect(fireEvent.keyDown(input(), { key: 'Enter' })).toBe(true);
  });

  it('adds what comes before a comma and keeps typing the rest', () => {
    render(<Field initial={[]} />);

    type('viagem,prai');

    expect(tags()).toEqual(['viagem']);
    expect(input()).toHaveValue('prai');
  });

  it('adds the text when leaving the field', () => {
    render(<Field initial={['viagem']} />);

    type('praia');
    fireEvent.blur(input());

    expect(tags()).toEqual(['viagem', 'praia']);
  });

  it('removes a tag and gives the focus back to the field', () => {
    render(<Field initial={['viagem', 'praia']} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remover tag viagem' }));

    expect(tags()).toEqual(['praia']);
    expect(input()).toHaveFocus();
  });

  it('takes no more text with 5 tags', () => {
    render(<Field initial={['a', 'b', 'c', 'd', 'e']} />);

    expect(input()).toHaveAttribute('readonly');
    expect(input()).toHaveAttribute('placeholder', 'Máximo de 5 tags');
  });
});
