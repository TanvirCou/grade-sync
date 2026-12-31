import { toneFill, toneFor } from '@/lib/tones';

const SubjectChip = ({ name }: { name: string }) => (
  <span className={`chip ${toneFill[toneFor(name)]}`}>{name}</span>
);

export default SubjectChip;
