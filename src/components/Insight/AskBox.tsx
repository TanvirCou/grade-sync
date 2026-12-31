'use client';

import { askQuestion, askReadyQuestion } from '@/lib/actions/insight.actions';
import type { ReadyQuestion } from '@/lib/ask/questions';
import type { Answer } from '@/lib/ask/tools';
import { useServerAction } from '@/lib/use-server-action';
import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';

const Bars = ({ rows }: { rows: Answer['rows'] }) => (
  <ul className="mb-6 flex flex-col gap-3">
    {rows.map(([label, value], index) => (
      <li key={index} className="flex items-center gap-3 text-[13px]">
        <span className="w-28 shrink-0 truncate font-medium sm:w-40">
          {label}
        </span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-page">
          <span
            className="block h-full rounded-full bg-brand"
            style={{ width: `${Math.min(Number(value), 100)}%` }}
          />
        </span>
        <span className="w-10 shrink-0 text-right tabular-nums">{value}</span>
      </li>
    ))}
  </ul>
);

const AnswerPanel = ({ answer }: { answer: Answer }) => (
  <section className="panel animate-fade-in" aria-live="polite">
    <h2 className="panel-title">{answer.title}</h2>
    <p className="mb-5 mt-0.5 text-[13px] text-muted">{answer.detail}</p>
    {answer.rows.length === 0 ? (
      <p className="py-6 text-center text-muted">
        No records match this question.
      </p>
    ) : (
      <>
        {answer.bars && <Bars rows={answer.rows} />}
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full text-left text-[13px]">
            <thead className="text-muted">
              <tr className="border-b border-line">
                {answer.columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="whitespace-nowrap py-2 pr-4 font-normal"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {answer.rows.map((row, index) => (
                <tr
                  key={index}
                  className="border-b border-line/70 last:border-0"
                >
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className={`py-2.5 pr-4 ${cellIndex === 0 ? 'font-medium' : ''}`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {answer.total > answer.rows.length && (
          <p className="mt-3 text-[13px] text-muted">
            Showing {answer.rows.length} of {answer.total}. Name a class or
            subject to see fewer.
          </p>
        )}
      </>
    )}
  </section>
);

const AskBox = ({
  questions,
  aiReady,
  example,
  setUpHint,
}: {
  questions: Pick<ReadyQuestion, 'id' | 'label'>[];
  aiReady: boolean;
  example: string;
  setUpHint: string;
}) => {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Answer>();
  const [error, setError] = useState('');
  const { pending, run } = useServerAction();

  const show = {
    onSuccess: (data?: Answer) => {
      setError('');
      setAnswer(data);
    },
    onError: (message: string) => {
      setAnswer(undefined);
      setError(message);
    },
  };

  return (
    <div className="grid max-w-4xl grid-cols-1 gap-4">
      <section className="panel">
        {aiReady ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(() => askQuestion({ question }), show);
            }}
          >
            <label htmlFor="question" className="mb-1.5 block font-medium">
              Your question
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="question"
                className="field h-11"
                value={question}
                maxLength={300}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={example}
              />
              <button
                type="submit"
                className="btn btn-primary h-11 sm:w-28"
                disabled={pending || !question.trim()}
              >
                {pending && (
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                    aria-hidden
                  />
                )}
                Ask
              </button>
            </div>
            <p className="mt-2 text-xs text-muted">
              Bangla works too. Only your question goes to the AI service, not
              the school records.
            </p>
          </form>
        ) : (
          <p className="leading-relaxed text-muted">{setUpHint}</p>
        )}

        <h2 className="mb-2.5 mt-5 border-t border-line pt-5 text-[13px] font-medium">
          Ready questions
        </h2>
        <div className="flex flex-wrap gap-2">
          {questions.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="btn btn-quiet h-auto min-h-9 whitespace-normal px-3 py-1.5 text-left text-[13px]"
              disabled={pending}
              onClick={() => run(() => askReadyQuestion({ id }), show)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-marigold-tint px-5 py-4 leading-relaxed text-marigold-deep"
        >
          {error}
        </p>
      )}
      {answer && <AnswerPanel answer={answer} />}
    </div>
  );
};

export default AskBox;
