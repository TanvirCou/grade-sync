import { LoaderCircle } from 'lucide-react';

const Loading = () => (
  <div role="status" className="flex h-screen items-center justify-center">
    <LoaderCircle size={28} className="animate-spin text-brand" aria-hidden />
    <span className="sr-only">Loading</span>
  </div>
);

export default Loading;
