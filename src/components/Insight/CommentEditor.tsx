'use client';

import { draftComment, saveComment } from '@/lib/actions/insight.actions';
import type { StudentFacts } from '@/lib/report-comments';
import { useServerAction } from '@/lib/use-server-action';
import { fullName } from '@/lib/utils';
import { CommentLanguage } from '@prisma/client';
import { LoaderCircle, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Label } from '../Form/fields';
import Overlay from '../ui/Overlay';

export type CommentRow = {
  id: string;
  name: string;
  surname: string;
  img: string | null;
  className: string;
  facts: StudentFacts;
  comment: {
    language: CommentLanguage;
    draft: string | null;
    approved: string | null;
  } | null;
};

const Editor = ({
  row,
  aiReady,
  close,
}: {
  row: CommentRow;
  aiReady: boolean;
  close: () => void;
}) => {
  const { comment, facts } = row;
  const [language, setLanguage] = useState<CommentLanguage>(
    comment?.language ?? 'ENGLISH'
  );
  const [text, setText] = useState(comment?.draft ?? comment?.approved ?? '');
  const draft = useServerAction();
  const save = useServerAction();
  const busy = draft.pending || save.pending;

  const onSave = (approve: boolean) =>
    save.run(
      () => saveComment({ studentId: row.id, language, text, approve }),
      {
        done: approve ? 'Comment shared with the family.' : 'Draft saved.',
        onSuccess: close,
      }
    );

  return (
    <div className="flex min-h-full flex-col">
      <dl className="mb-5 flex flex-wrap gap-x-6 gap-y-3 rounded-xl bg-page px-4 py-3 text-[13px]">
        <div>
          <dt className="text-xs text-muted">Attendance</dt>
          <dd className="font-medium">
            {facts.attendancePercent === null
              ? 'Not taken'
              : `${facts.attendancePercent}%`}
          </dd>
        </div>
        {facts.subjects.map((item) => (
          <div key={item.subject}>
            <dt className="text-xs text-muted">{item.subject}</dt>
            <dd className="font-medium">
              {item.latest}
              <span className="font-normal text-muted">
                {' '}
                (average {item.average})
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mb-4 flex items-end gap-2">
        <div className="flex-1">
          <Label htmlFor="language">Language</Label>
          <select
            id="language"
            className="field"
            value={language}
            onChange={(event) =>
              setLanguage(event.target.value as CommentLanguage)
            }
          >
            <option value="ENGLISH">English</option>
            <option value="BANGLA">Bangla</option>
          </select>
        </div>
        {aiReady && (
          <button
            type="button"
            className="btn btn-quiet h-[42px]"
            disabled={busy}
            onClick={() =>
              draft.run(() => draftComment({ studentId: row.id, language }), {
                onSuccess: (written) => written && setText(written),
              })
            }
          >
            {draft.pending && (
              <LoaderCircle size={16} className="animate-spin" aria-hidden />
            )}
            {text ? 'Write a new AI draft' : 'Write an AI draft'}
          </button>
        )}
      </div>

      <Label htmlFor="comment">Comment</Label>
      <textarea
        id="comment"
        className="field min-h-52 leading-relaxed"
        lang={language === 'BANGLA' ? 'bn' : 'en'}
        value={text}
        maxLength={2000}
        onChange={(event) => setText(event.target.value)}
        placeholder={`How is ${row.name} doing, and what could come next?`}
      />
      <p className="mb-6 mt-2 text-xs leading-relaxed text-muted">
        {comment?.approved && comment.draft
          ? 'The family still sees the last shared comment until you share this one. '
          : 'The family sees nothing until you share it. '}
        {aiReady &&
          'The AI service gets marks and attendance only, never the name.'}
      </p>

      <div className="sticky bottom-0 -mx-5 mt-auto flex gap-2 border-t border-line bg-white px-5 py-4 sm:-mx-6 sm:px-6">
        <button
          type="button"
          className="btn btn-quiet h-11 flex-1"
          disabled={busy || !text.trim()}
          onClick={() => onSave(false)}
        >
          Save draft
        </button>
        <button
          type="button"
          className="btn btn-primary h-11 flex-1"
          disabled={busy || !text.trim()}
          onClick={() => onSave(true)}
        >
          Share with family
        </button>
      </div>
    </div>
  );
};

const CommentEditor = ({
  row,
  aiReady,
}: {
  row: CommentRow;
  aiReady: boolean;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="icon-btn"
        aria-label={`Write a comment for ${fullName(row)}`}
        title="Write comment"
        onClick={() => setOpen(true)}
      >
        <Pencil size={17} />
      </button>
      {open && (
        <Overlay
          title={`Comment for ${fullName(row)}`}
          variant="sheet"
          onClose={() => setOpen(false)}
        >
          <Editor row={row} aiReady={aiReady} close={() => setOpen(false)} />
        </Overlay>
      )}
    </>
  );
};

export default CommentEditor;
