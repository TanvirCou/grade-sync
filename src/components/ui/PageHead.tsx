const PageHead = ({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) => (
  <header className="mb-5">
    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
    {children && (
      <p className="mt-1 max-w-2xl leading-relaxed text-muted">{children}</p>
    )}
  </header>
);

export default PageHead;
