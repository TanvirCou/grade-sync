'use client';
import { useUser } from '@clerk/nextjs';
import Loading from './loading';
import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';

const Homepage = () => {
  const { user } = useUser();
  const router = useRouter();

  useEffect(() => {
    const role = user?.publicMetadata.role;
    if (role) {
      router.push(`/${role}`);
    } else {
      router.push('/sign-in');
    }
  }, [user, router]);

  return <Loading />;
};

export default Homepage;
