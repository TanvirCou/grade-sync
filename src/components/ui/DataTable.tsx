export type Column<Row> = {
  header: string;
  cell: (row: Row) => React.ReactNode;
};

type DataTableProps<Row> = {
  rows: Row[];
  columns: Column<Row>[];
  /** Edit and delete buttons, for people allowed to use them. */
  actions?: (row: Row) => React.ReactNode;
  empty: string;
};

// A table on wide screens. On small ones each row becomes its own card with the
// first column as its heading, so nothing scrolls sideways.
const DataTable = <Row extends { id: string | number }>({
  rows,
  columns,
  actions,
  empty,
}: DataTableProps<Row>) => {
  if (rows.length === 0) {
    return (
      <p className="rounded-2xl bg-white px-5 py-14 text-center text-muted">
        {empty}
      </p>
    );
  }

  const [first, ...rest] = columns;

  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl bg-white md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-[13px] text-muted">
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className="px-3 py-3 font-normal first:pl-5"
                >
                  {column.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="w-0 py-3 pr-5">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-line/70 transition-colors last:border-0 hover:bg-page/50"
              >
                {columns.map((column, index) => (
                  <td
                    key={column.header}
                    className={`px-3 py-2.5 first:pl-5 ${index === 0 ? 'font-medium' : ''}`}
                  >
                    {column.cell(row)}
                  </td>
                ))}
                {actions && (
                  <td className="py-2.5 pr-4">
                    <div className="flex justify-end gap-0.5">
                      {actions(row)}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 md:hidden">
        {rows.map((row) => (
          <li
            key={row.id}
            className="rounded-2xl bg-white p-4 ring-1 ring-line/70"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 font-medium">{first.cell(row)}</div>
              {actions && (
                <div className="-my-1 -mr-2 flex shrink-0">{actions(row)}</div>
              )}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line/70 pt-3 text-[13px]">
              {rest.map((column) => (
                <div key={column.header} className="min-w-0">
                  <dt className="text-xs text-muted">{column.header}</dt>
                  <dd className="break-words">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
};

export default DataTable;
