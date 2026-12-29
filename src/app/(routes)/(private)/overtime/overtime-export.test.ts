import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportOvertimeCsv, withBom } from './overtime-export';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@/lib/axios-instance', () => ({ customInstance: mocks.request }));

let blobs: Blob[] = [];
let fileNames: string[] = [];

const readBytes = (blob: Blob) =>
  new Promise<number[]>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve([...new Uint8Array(reader.result as ArrayBuffer)]);
    reader.readAsArrayBuffer(blob);
  });

beforeEach(() => {
  blobs = [];
  fileNames = [];
  mocks.request.mockResolvedValue('data;horas');
  URL.createObjectURL = vi.fn((blob: Blob) => {
    blobs.push(blob);
    return 'blob:x';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    fileNames.push(this.download);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  mocks.request.mockReset();
});

describe('exportOvertimeCsv', () => {
  it('adds the BOM to the CSV', async () => {
    await exportOvertimeCsv({ month: 12, year: 2026 });

    const bytes = await readBytes(blobs[0]);
    expect(bytes.slice(0, 3)).toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes).toHaveLength(3 + 'data;horas'.length);
  });

  it('does not double the BOM', () => {
    expect(withBom(withBom('data;horas'))).toBe('\uFEFFdata;horas');
  });

  it('names the file after the month', async () => {
    await exportOvertimeCsv({ month: 12, year: 2026, companyId: 'company-a' });

    expect(fileNames).toEqual(['horas-extras-2026-12.csv']);
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/overtime/export',
        params: { month: 12, year: 2026, companyId: 'company-a' },
      })
    );
  });
});
