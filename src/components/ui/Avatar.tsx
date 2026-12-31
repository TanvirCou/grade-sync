import { toneFill, toneFor } from '@/lib/tones';
import Image from 'next/image';

const SIZES = {
  sm: { px: 34, className: 'h-[34px] w-[34px] text-xs' },
  lg: { px: 88, className: 'h-[88px] w-[88px] text-2xl' },
};

const Avatar = ({
  name,
  surname,
  img,
  size = 'sm',
}: {
  name: string;
  surname: string;
  img?: string | null;
  size?: keyof typeof SIZES;
}) => {
  const { px, className } = SIZES[size];

  if (img) {
    return (
      <Image
        src={img}
        alt=""
        width={px}
        height={px}
        className={`${className} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={`${className} ${toneFill[toneFor(name + surname)]} flex shrink-0 items-center justify-center rounded-full font-semibold`}
    >
      {name.charAt(0)}
      {surname.charAt(0)}
    </span>
  );
};

export default Avatar;
