import { SidebarProvider } from '@/components/ui/sidebar';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OvertimeHeader } from './overtime-header';

vi.mock('@/components/notifications/notification-bell', () => ({ NotificationBell: () => null }));
vi.mock('@/forms/upsert-overtime.form', () => ({ UpsertOvertimeForm: () => null }));
vi.mock('./companies-manager', () => ({ CompaniesManager: () => null }));

const desktopWidth = window.innerWidth;

afterEach(() => {
  cleanup();
  window.innerWidth = desktopWidth;
});

const renderAt = (width: number, isExportingPdf = false) => {
  window.innerWidth = width;
  render(
    <SidebarProvider>
      <OvertimeHeader
        monthYear={{ month: 12, year: 2026 }}
        onChangeMonth={vi.fn()}
        isExportingPdf={isExportingPdf}
        onPdf={vi.fn()}
        onCsv={vi.fn()}
        onCompanyRemoved={vi.fn()}
      />
    </SidebarProvider>
  );
  return within(screen.getByRole('banner'));
};

describe('OvertimeHeader', () => {
  it('shows the month in the header', () => {
    const header = renderAt(1280);

    expect(header.getByText('Dezembro de 2026')).toBeInTheDocument();
    expect(header.getByRole('button', { name: 'Mês anterior' })).toBeInTheDocument();
  });

  // O jsdom não aplica CSS: a medida de 997 a 1279 px só se confere pela classe.
  // Nada de xl:not-sr-only: ele repõe white-space normal e o texto quebra dentro do botão.
  it.each(['Exportar', 'Empresas'])('keeps the name of "%s" when only the icon shows', (name) => {
    const header = renderAt(1100);

    const button = header.getByRole('button', { name });
    expect(within(button).getByText(name)).toHaveClass('max-xl:sr-only');
    expect(button).toHaveClass('max-xl:px-2.5');
  });

  // O texto do carregamento também alargaria o botão e quebraria o mês em duas linhas.
  it('keeps only the spinner while the PDF is generated at that width', () => {
    const header = renderAt(1100, true);

    const button = header.getByRole('button', { name: 'Gerando PDF' });
    expect(within(button).getByText('Gerando PDF')).toHaveClass('max-xl:sr-only');
  });
});
