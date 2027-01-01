import AiSettingsForm from '@/components/Settings/AiSettingsForm';
import AiUsage from '@/components/Settings/AiUsage';
import EmailSettingsForm from '@/components/Settings/EmailSettingsForm';
import PageHead from '@/components/ui/PageHead';
import Panel from '@/components/ui/Panel';
import { getSettings } from '@/lib/ai';
import { requirePage } from '@/lib/page-access';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'GradeSync | Settings' };

const SettingsPage = async () => {
  await requirePage('/settings(.*)');
  const settings = await getSettings();

  // Only these fields go to the browser. The keys stay on the server.
  return (
    <>
      <PageHead title="Settings" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="AI service">
          <AiSettingsForm
            saved={{
              provider: settings?.aiProvider ?? null,
              model: settings?.aiModel ?? null,
              keyHint: settings?.aiKeyHint ?? null,
              inputPrice: settings?.aiInputPrice ?? null,
              outputPrice: settings?.aiOutputPrice ?? null,
              dailyLimit: settings?.aiDailyLimit ?? 200,
            }}
          />
        </Panel>
        <Panel
          title="Emails to parents"
          action={
            <Link href="/notifications" className="text-link">
              Sent emails
            </Link>
          }
        >
          <EmailSettingsForm
            saved={{
              keyHint: settings?.emailKeyHint ?? null,
              from: settings?.emailFrom ?? null,
              absences: settings?.notifyAbsences ?? false,
              results: settings?.notifyResults ?? false,
            }}
          />
        </Panel>
        <Panel title="AI use in the last 30 days" className="xl:col-span-2">
          <AiUsage />
        </Panel>
      </div>
    </>
  );
};

export default SettingsPage;
