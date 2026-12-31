'use client';

import { explainRisk, reviewRisk } from '@/lib/actions/insight.actions';
import type { RiskRow } from '@/lib/risk';
import { useServerAction } from '@/lib/use-server-action';
import { formatDate, fullName } from '@/lib/utils';
import { LoaderCircle } from 'lucide-react';
import Avatar from '../ui/Avatar';

const RiskCard = ({ row, aiReady }: { row: RiskRow; aiReady: boolean }) => {
  const explain = useServerAction();
  const review = useServerAction();
  const studentId = row.id;

  return (
    <li className="flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-line/70 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex min-w-0 gap-3.5">
        <Avatar {...row} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="font-semibold">{fullName(row)}</h2>
            <span className="text-[13px] text-muted">
              Class {row.className}
            </span>
            {row.risk.urgent && (
              <span className="chip bg-brick-tint text-brick-deep">Urgent</span>
            )}
          </div>
          <ul className="mt-1.5 list-disc pl-4 leading-relaxed marker:text-muted">
            {row.risk.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          {row.explanation && (
            <p className="mt-3 max-w-2xl rounded-xl bg-page px-4 py-3 leading-relaxed">
              {row.explanation}
              <span className="mt-1 block text-xs text-muted">
                Written by AI from the reasons above.
              </span>
            </p>
          )}
          {row.review && (
            <p className="mt-2 text-[13px] text-muted">
              Marked {row.review.status === 'SEEN' ? 'as seen' : 'as wrong'} by{' '}
              {row.review.by}, {formatDate(row.review.at)}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
        {!row.review && aiReady && !row.explanation && (
          <button
            type="button"
            className="btn btn-quiet h-9 px-3"
            disabled={explain.pending}
            onClick={() => explain.run(() => explainRisk({ studentId }))}
          >
            {explain.pending && (
              <LoaderCircle size={15} className="animate-spin" aria-hidden />
            )}
            Explain with AI
          </button>
        )}
        {row.review ? (
          <button
            type="button"
            className="btn btn-quiet h-9 px-3"
            disabled={review.pending}
            onClick={() =>
              review.run(() => reviewRisk({ studentId, status: null }))
            }
          >
            Put back
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-quiet h-9 px-3"
              disabled={review.pending}
              onClick={() =>
                review.run(() => reviewRisk({ studentId, status: 'WRONG' }), {
                  done: `${row.name} marked as a wrong alert.`,
                })
              }
            >
              Wrong alert
            </button>
            <button
              type="button"
              className="btn btn-primary h-9 px-3"
              disabled={review.pending}
              onClick={() =>
                review.run(() => reviewRisk({ studentId, status: 'SEEN' }), {
                  done: `${row.name} marked as seen.`,
                })
              }
            >
              Mark as seen
            </button>
          </>
        )}
      </div>
    </li>
  );
};

export default RiskCard;
