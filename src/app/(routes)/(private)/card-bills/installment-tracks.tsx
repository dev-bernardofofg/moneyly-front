'use client';

import { FN_UTILS_NUMBERS } from '@/lib/number';
import type { IInstallmentTracksProps } from '@/types/routes-card-bills.type';
import {
  CELL_SEPARATOR,
  FINISHED_SUMMARY,
  NO_FORECAST_HINT,
  NO_INSTALLMENTS_MESSAGE,
  NO_ONGOING_MESSAGE,
  REMAINING_LABEL,
  TRACK_ENDED_PREFIX,
  TRACKS_TITLE,
} from './card-bills.constant';
import { installmentTracks, monthAndYear } from './card-bills.helpers';
import { InstallmentTrack } from './installment-track';

export const InstallmentTracks = ({ items, owedDue }: IInstallmentTracksProps) => {
  const money = FN_UTILS_NUMBERS.formatCurrency;
  const { ongoing, finished, remaining } = installmentTracks(items, owedDue);

  return (
    <div className="glass min-w-0 rounded-2xl border p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-semibold">{TRACKS_TITLE}</h2>
        {remaining > 0 && (
          <span className="text-xs tabular-nums text-muted-foreground">
            {`${REMAINING_LABEL} ${money(remaining)}`}
          </span>
        )}
      </div>
      {items.length === 0 && (
        <div className="mt-3 space-y-1">
          <p className="text-sm text-muted-foreground">{NO_INSTALLMENTS_MESSAGE}</p>
          <p className="text-xs text-muted-foreground">{NO_FORECAST_HINT}</p>
        </div>
      )}
      {items.length > 0 && ongoing.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">{NO_ONGOING_MESSAGE}</p>
      )}
      {ongoing.length > 0 && (
        <ul className="mt-2">
          {ongoing.map((track) => (
            <InstallmentTrack key={track.key} track={track} />
          ))}
        </ul>
      )}
      {finished.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer rounded-sm py-3 text-muted-foreground tablet:py-1 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid">
            {FINISHED_SUMMARY(finished.length)}
          </summary>
          <ul className="mt-1">
            {finished.map((track) => (
              <li key={track.key} className="flex flex-wrap justify-between gap-x-3 py-1">
                <span className="min-w-0 truncate">{track.title}</span>
                <span className="text-xs text-muted-foreground">
                  {`${track.count}x de ${money(track.amount)}${CELL_SEPARATOR}${TRACK_ENDED_PREFIX} ${monthAndYear(track.endsAt)}`}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
};
