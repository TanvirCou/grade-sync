import RiskCard from '@/components/Insight/RiskCard';
import PageHead from '@/components/ui/PageHead';
import { isAiReady } from '@/lib/ai';
import { requirePage } from '@/lib/page-access';
import { getRiskList } from '@/lib/risk';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'GradeSync | Needs attention' };

const AtRiskPage = async () => {
  const user = await requirePage('/at-risk(.*)');

  const [rows, aiReady] = await Promise.all([getRiskList(user), isAiReady()]);
  const open = rows.filter((row) => !row.review);
  const reviewed = rows.filter((row) => row.review);

  return (
    <>
      <PageHead title="Needs attention">
        Students who missed school or whose marks fell, from the last 2 weeks of
        attendance and recent results. A student you mark comes back if things
        get worse.
      </PageHead>

      {open.length === 0 ? (
        <p className="rounded-2xl bg-white px-5 py-14 text-center text-muted">
          Nobody needs attention right now.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {open.map((row) => (
            <RiskCard key={row.id} row={row} aiReady={aiReady} />
          ))}
        </ul>
      )}

      {reviewed.length > 0 && (
        <details className="mt-6">
          <summary className="w-fit cursor-pointer rounded font-medium">
            Already reviewed ({reviewed.length})
          </summary>
          <ul className="mt-3 flex flex-col gap-3">
            {reviewed.map((row) => (
              <RiskCard key={row.id} row={row} aiReady={aiReady} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
};

export default AtRiskPage;
