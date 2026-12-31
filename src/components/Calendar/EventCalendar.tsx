'use client';

import { formatDateTimeLocal } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Calendar from 'react-calendar';

const EventCalendar = ({ day }: { day: string }) => {
  const [value, setValue] = useState(() => {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date);
  });
  const router = useRouter();

  const handleChange = (next: unknown) => {
    if (!(next instanceof Date)) return;
    setValue(next);
    router.push(`?date=${formatDateTimeLocal(next).slice(0, 10)}`, {
      scroll: false,
    });
  };

  return (
    <Calendar
      locale="en-GB"
      onChange={handleChange}
      value={value}
      prev2Label={null}
      next2Label={null}
    />
  );
};

export default EventCalendar;
