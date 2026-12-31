'use client';

import { fullName } from '@/lib/utils';
import Avatar from '@/components/ui/Avatar';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export type Person = {
  id: string;
  username: string;
  name: string;
  surname: string;
  img?: string | null;
};

// The list's full height plus the form's button bar.
const LIST_SPACE = 320;

type Kind = 'students' | 'parents';

const search = async (kind: Kind, params: string): Promise<Person[]> => {
  const response = await fetch(`/api/${kind}/search?${params}`);
  return response.ok ? response.json() : [];
};

/** A search box that offers matching people. */
export const PersonSearch = ({
  id,
  kind,
  exclude = [],
  hasError,
  onSelect,
}: {
  id?: string;
  kind: Kind;
  exclude?: string[];
  hasError?: boolean;
  onSelect: (person: Person) => void;
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[] | null>(null);
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setResults(null);
    const text = query.trim();
    if (!text) return;

    let stale = false;
    const timer = setTimeout(async () => {
      const found = await search(kind, `q=${encodeURIComponent(text)}`).catch(
        () => []
      );
      if (!stale) setResults(found);
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query, kind]);

  const openList = () => {
    // Near the bottom of the screen the list opens upwards.
    const box = wrapper.current?.getBoundingClientRect();
    setAbove(!!box && window.innerHeight - box.bottom < LIST_SPACE);
    setOpen(true);
  };

  const shown = results?.filter((person) => !exclude.includes(person.id));

  return (
    <div
      ref={wrapper}
      className="relative"
      onBlur={(event) => {
        if (!wrapper.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Search
        size={16}
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        id={id}
        type="text"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          openList();
        }}
        onFocus={openList}
        onKeyDown={(event) => {
          // Enter would submit the whole form.
          if (event.key === 'Enter') event.preventDefault();
          // The first Escape closes the list, the next one the form.
          if (event.key === 'Escape' && open && query.trim()) {
            event.stopPropagation();
            setOpen(false);
          }
        }}
        placeholder="Search by name or username"
        className={`field pl-9 ${hasError ? 'field-error' : ''}`}
      />
      {open && query.trim() && (
        <div
          className={`absolute z-20 max-h-56 w-full overflow-y-auto rounded-xl bg-white p-1 shadow-xl shadow-brand-deep/15 ring-1 ring-line ${above ? 'bottom-full mb-1' : 'mt-1'}`}
        >
          {!shown && <p className="px-3 py-2.5 text-muted">Searching</p>}
          {shown?.length === 0 && (
            <p className="px-3 py-2.5 text-muted">No {kind} match this name.</p>
          )}
          {shown?.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => {
                onSelect(person);
                setQuery('');
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-page focus-visible:bg-page"
            >
              <Avatar {...person} />
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-medium">
                  {fullName(person)}
                </span>
                <span className="text-xs text-muted">{person.username}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/** Picks one person and keeps their id as the field's value. */
export const PersonPicker = ({
  id,
  kind,
  value,
  onChange,
  hasError,
}: {
  id?: string;
  kind: Kind;
  value?: string;
  onChange: (id: string) => void;
  hasError?: boolean;
}) => {
  const [person, setPerson] = useState<Person | null>(null);

  // When editing, only the id is known, so look the person up.
  useEffect(() => {
    if (!value || person?.id === value) return;
    let stale = false;
    search(kind, `id=${encodeURIComponent(value)}`)
      .then(([found]) => {
        if (!stale && found) setPerson(found);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [kind, value, person?.id]);

  if (value && person) {
    return (
      <div className="flex items-center gap-3 rounded-lg bg-page py-1.5 pl-2 pr-1">
        <Avatar {...person} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate font-medium">{fullName(person)}</span>
          <span className="text-xs text-muted">{person.username}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setPerson(null);
            onChange('');
          }}
          className="icon-btn hover:bg-white"
          aria-label={`Remove ${fullName(person)}`}
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <PersonSearch
      id={id}
      kind={kind}
      hasError={hasError}
      onSelect={(found) => {
        setPerson(found);
        onChange(found.id);
      }}
    />
  );
};
