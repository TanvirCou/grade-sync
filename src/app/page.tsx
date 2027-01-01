'use client';
import { useUser } from '@clerk/nextjs';
import Loading from './loading';
import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';

const Homepage = () => {
  const { isLoaded, user } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    const role = user?.publicMetadata.role;
    if (role) {
      router.replace(`/${role}`);
    } else {
      router.replace('/sign-in');
    }
  }, [isLoaded, user, router]);

  return <Loading />;
};

export default Homepage;
