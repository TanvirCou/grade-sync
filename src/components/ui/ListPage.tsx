import Pagination from '@/components/Table/Pagination';
import TableSearch from '@/components/Table/TableSearch';

const ListPage = ({
  title,
  searchLabel,
  count,
  page,
  create,
  children,
}: {
  title: string;
  searchLabel: string;
  count: number;
  page: number;
  create?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="flex items-baseline gap-2.5 text-2xl font-semibold tracking-tight">
        {title}
        <span className="text-sm font-normal tracking-normal text-muted">
          {count}
        </span>
      </h1>
      <div className="flex w-full gap-2 sm:w-auto">
        <TableSearch label={searchLabel} />
        {create}
      </div>
    </div>
    {children}
    <Pagination page={page} count={count} />
  </>
);

export default ListPage;
