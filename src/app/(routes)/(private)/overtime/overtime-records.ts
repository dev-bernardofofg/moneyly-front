import { getOvertime } from '@/api/generated/hooks/overtime/overtime';
import type { OvertimeRecord } from '@/api/generated/types/OvertimeRecord';
import type { IOvertimeRecordsParams } from '@/types/routes-overtime.type';
import { OVERTIME_PAGE_LIMIT } from './overtime.constant';

export const fetchOvertimeRecords = async (
  { month, year, companyId }: IOvertimeRecordsParams,
  signal?: AbortSignal
) => {
  const records: OvertimeRecord[] = [];
  for (let page = 1; ; page++) {
    const response = await getOvertime(
      { month, year, companyId, page, limit: OVERTIME_PAGE_LIMIT },
      signal
    );
    records.push(...response.data);
    if (!response.pagination.hasNext) return records;
  }
};
