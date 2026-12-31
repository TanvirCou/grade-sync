const Panel = ({
  title,
  action,
  className = '',
  children,
}: {
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <section className={`panel ${className}`}>
    <div className="mb-4 flex items-baseline justify-between gap-3">
      <h2 className="panel-title">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

export const EmptyNote = ({ children }: { children: React.ReactNode }) => (
  <p className="py-4 text-[13px] text-muted">{children}</p>
);

export default Panel;
