import Avatar from '@/components/ui/Avatar';
import Panel, { EmptyNote } from '@/components/ui/Panel';
import { getCurrentUser } from '@/lib/auth';
import { getRiskList } from '@/lib/risk';
import { fullName } from '@/lib/utils';
import Link from 'next/link';

const SHOWN = 4;

const RiskPanel = async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const open = (await getRiskList(user)).filter((row) => !row.review);

  return (
    <Panel
      title="Needs attention"
      action={
        <Link href="/at-risk" className="text-link">
          {open.length > SHOWN ? `See all ${open.length}` : 'Open'}
        </Link>
      }
    >
      {open.length === 0 ? (
        <EmptyNote>Nobody needs attention right now.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {open.slice(0, SHOWN).map((row) => (
            <li key={row.id} className="flex gap-3">
              <Avatar {...row} />
              <div className="min-w-0 leading-snug">
                <p className="font-medium">
                  {fullName(row)}{' '}
                  <span className="text-[13px] font-normal text-muted">
                    {row.className}
                  </span>
                </p>
                <p className="text-[13px] text-muted">{row.risk.reasons[0]}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

export default RiskPanel;
