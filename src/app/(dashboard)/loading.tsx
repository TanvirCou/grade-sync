const Loading = () => (
  <div
    role="status"
    className="grid animate-pulse grid-cols-1 gap-4 xl:grid-cols-3"
  >
    <span className="sr-only">Loading</span>
    <div className="h-52 rounded-2xl bg-brand-deep/10 xl:col-span-3" />
    <div className="h-96 rounded-2xl bg-white xl:col-span-2" />
    <div className="h-96 rounded-2xl bg-white" />
  </div>
);

export default Loading;
