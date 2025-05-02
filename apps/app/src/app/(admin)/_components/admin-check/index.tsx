'use client';

import { useSessionContext } from '@/providers/session-provider';
import { redirect } from 'next/navigation';
import { useEffect } from 'react';

export default function AdminCheck() {
  const { user, isPending } = useSessionContext();

  useEffect(() => {
    if (!isPending && user?.role !== 'ADMIN') {
      redirect('/');
    }
  }, [user, isPending]);

  return null;
}
