'use client';

import { syncMyPhoto } from '@/lib/actions/photo.actions';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

// Runs once per visit, and again whenever the photo changes in "My profile".
const PhotoSync = () => {
  const { user } = useUser();
  const router = useRouter();
  const imageUrl = user?.imageUrl;
  const latestUser = useRef(user);
  latestUser.current = user;

  useEffect(() => {
    if (!imageUrl) return;
    syncMyPhoto()
      .then((changed) => {
        if (changed === 'clerk') return latestUser.current?.reload();
        if (changed === 'database') router.refresh();
      })
      .catch(() => {});
  }, [imageUrl, router]);

  return null;
};

export default PhotoSync;
