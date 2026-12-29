'use client';

import { Header } from '@/components/layout/header';
import { Fade } from '@/components/motions/fade';
import { AccountsShortcut } from './accounts-shortcut';
import { CategoriesShortcut } from './categories-shortcut';
import { DevicePanel } from './device-panel';
import { IdentityPanel } from './identity-panel';
import { OvertimeShortcut } from './overtime-shortcut';
import { PAGE_TITLE, SHORTCUTS_LABEL } from './profile.constant';
import { RecurringShortcut } from './recurring-shortcut';
import { SessionPanel } from './session-panel';

export default function ProfilePage() {
  return (
    <Fade>
      <Header title={PAGE_TITLE} />
      {/* content-start: o Fade dá 1fr de altura; sem isso as linhas do grid esticam os blocos. */}
      <div className="grid grid-cols-1 content-start gap-3 overflow-y-auto p-3 pb-28 md:px-5 md:pt-4 tablet:pb-4">
        {/* Grade à parte: no corpo, de altura fixa, a linha 1fr esticaria a identidade. */}
        <div className="grid grid-cols-1 gap-3 tablet:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)] lg:grid-rows-[1fr_auto]">
          <IdentityPanel />
          <DevicePanel />
          <SessionPanel />
        </div>
        <ul aria-label={SHORTCUTS_LABEL} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <AccountsShortcut />
          <RecurringShortcut />
          <OvertimeShortcut />
          <CategoriesShortcut />
        </ul>
      </div>
    </Fade>
  );
}
