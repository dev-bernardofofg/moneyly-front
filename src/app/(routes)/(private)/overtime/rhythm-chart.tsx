import { useElementSize } from '@/hooks/use-element-size';
import type { IChartCursor, IRhythmChartProps } from '@/types/routes-overtime.type';
import { useRef, useState, type KeyboardEvent, type PointerEvent, type MouseEvent } from 'react';
import { CHART_LABEL, CHART_PADDING } from './overtime.constant';
import { dayOfMonth, monthKey } from './overtime.helpers';
import { chartDay, describeChartDay } from './rhythm-chart.helpers';
import { RhythmDrawing } from './rhythm-drawing';
import { chartFrame } from './rhythm-frame.helpers';
import { RhythmTooltip } from './rhythm-tooltip';

export const RhythmChart = ({ data, selectedDay, onSelectDay }: IRhythmChartProps) => {
  const [boxRef, size] = useElementSize<HTMLDivElement>();
  const [cursor, setCursor] = useState<IChartCursor | null>(null);
  // Guardado à parte: o ponteiro que passa por cima não pode apagar onde o teclado estava.
  const [keyboardDay, setKeyboardDay] = useState<number | null>(null);
  const isPressing = useRef(false);

  let frame = null;
  if (size) frame = chartFrame({ data, size });

  const startDay = () => {
    if (selectedDay.startsWith(monthKey(data.viewed))) return dayOfMonth(selectedDay);
    return 1;
  };

  const dayAt = (event: MouseEvent<HTMLDivElement>) => {
    if (!frame) return null;
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const day = Math.ceil((offset - CHART_PADDING.left) / frame.slot);
    return Math.max(1, Math.min(frame.days, day));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const day = dayAt(event);
    if (day) setCursor({ day, isSpoken: false });
  };

  const moveByKeyboard = (day: number) => {
    setKeyboardDay(day);
    setCursor({ day, isSpoken: true });
  };

  const handlePointerLeave = () => {
    if (!keyboardDay) return setCursor(null);
    setCursor({ day: keyboardDay, isSpoken: false });
  };

  const clearCursor = () => {
    setKeyboardDay(null);
    setCursor(null);
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    isPressing.current = false;
    // Clique sem ponteiro (leitor de tela): vale o dia anunciado, não o clientX.
    if (event.detail === 0) {
      let spoken = startDay();
      if (cursor) spoken = cursor.day;
      return onSelectDay(chartDay(data.viewed, spoken));
    }
    const day = dayAt(event);
    if (!day) return;
    setKeyboardDay(null);
    setCursor({ day, isSpoken: false });
    onSelectDay(chartDay(data.viewed, day));
  };

  // No toque o pointerleave vem antes do foco: sem o isPressing, anunciaria um dia não tocado.
  const handleFocus = () => {
    if (isPressing.current) {
      isPressing.current = false;
      return;
    }
    if (!cursor) moveByKeyboard(startDay());
  };

  const handleBlur = () => {
    isPressing.current = false;
    clearCursor();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!frame) return;
    if (event.key === 'Escape') return clearCursor();
    let day = startDay();
    if (cursor) day = cursor.day;

    if (event.key === 'Enter') onSelectDay(chartDay(data.viewed, day));
    else if (event.key === 'ArrowLeft') moveByKeyboard(Math.max(1, day - 1));
    else if (event.key === 'ArrowRight') moveByKeyboard(Math.min(frame.days, day + 1));
    else return;
    event.preventDefault();
  };

  let cursorDay: number | null = null;
  if (cursor) cursorDay = cursor.day;
  let announcement = '';
  if (cursor?.isSpoken) announcement = describeChartDay({ ...data, day: cursor.day });

  return (
    <div
      ref={boxRef}
      role="group"
      tabIndex={0}
      aria-label={CHART_LABEL}
      onPointerMove={handlePointerMove}
      onPointerDown={() => (isPressing.current = true)}
      onPointerCancel={() => (isPressing.current = false)}
      onPointerLeave={handlePointerLeave}
      onBlur={handleBlur}
      onFocus={handleFocus}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="relative mt-1.5 min-h-52 flex-1 cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      {frame && size && (
        <RhythmDrawing
          data={data}
          frame={frame}
          size={size}
          selectedDay={selectedDay}
          cursorDay={cursorDay}
        />
      )}
      {frame && size && cursor && (
        <RhythmTooltip
          text={describeChartDay({ ...data, day: cursor.day })}
          at={frame.x(cursor.day)}
          chartWidth={size.width}
        />
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
};
