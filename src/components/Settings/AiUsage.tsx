import { EmptyNote } from '@/components/ui/Panel';
import { prisma } from '@/lib/prisma';
import { AiFeature } from '@prisma/client';

const LABEL: Record<AiFeature, string> = {
  ASK: 'Questions',
  RISK: 'Alert explanations',
  COMMENT: 'Report comments',
  TEST: 'Test questions',
};

const number = new Intl.NumberFormat('en-GB');

const AiUsage = async () => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [rows, answered] = await Promise.all([
    prisma.aiCall.groupBy({
      by: ['feature'],
      where: { createdAt: { gte: since } },
      _count: true,
      _sum: { inputTokens: true, outputTokens: true, cost: true },
      _avg: { milliseconds: true },
    }),
    prisma.aiCall.groupBy({
      by: ['feature'],
      where: { createdAt: { gte: since }, ok: true },
      _count: true,
    }),
  ]);

  if (rows.length === 0) {
    return <EmptyNote>No AI requests in the last 30 days.</EmptyNote>;
  }

  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full min-w-[560px] text-left text-[13px]">
        <thead className="text-muted">
          <tr className="border-b border-line">
            {[
              'Used for',
              'Requests',
              'Failed',
              'Tokens',
              'Average time',
              'Cost',
            ].map((header, index) => (
              <th
                key={header}
                scope="col"
                className={`py-2 font-normal ${index ? 'pl-4 text-right' : ''}`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((row) => {
            const good =
              answered.find((item) => item.feature === row.feature)?._count ??
              0;
            const cells = [
              number.format(row._count),
              number.format(row._count - good),
              number.format(
                (row._sum.inputTokens ?? 0) + (row._sum.outputTokens ?? 0)
              ),
              `${((row._avg.milliseconds ?? 0) / 1000).toFixed(1)} s`,
              row._sum.cost === null
                ? 'No price'
                : `$${row._sum.cost.toFixed(4)}`,
            ];
            return (
              <tr
                key={row.feature}
                className="border-b border-line/70 last:border-0"
              >
                <th scope="row" className="py-2.5 font-medium">
                  {LABEL[row.feature]}
                </th>
                {cells.map((cell, index) => (
                  <td key={index} className="py-2.5 pl-4 text-right">
                    {cell}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default AiUsage;
