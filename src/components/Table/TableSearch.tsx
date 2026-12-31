'use client';

import { Search } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const TableSearch = ({ label }: { label: string }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get('search') ?? '';

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(
      new FormData(event.currentTarget).get('search') ?? ''
    ).trim();

    const params = new URLSearchParams(searchParams);
    // A new search starts again from the first page.
    params.delete('page');
    if (value) params.set('search', value);
    else params.delete('search');
    router.push(`${pathname}?${params}`);
  };

  return (
    <form
      key={current}
      role="search"
      onSubmit={handleSubmit}
      className="relative flex-1 sm:w-72 sm:flex-none"
    >
      <Search
        size={16}
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        name="search"
        aria-label={label}
        placeholder={label}
        defaultValue={current}
        className="field h-10 py-0 pl-9"
      />
    </form>
  );
};

export default TableSearch;
