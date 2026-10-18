'use server';

import { redirect } from 'next/navigation';
import { endSession, startDevSession, startSession } from '@/lib/auth';

export async function signIn(idToken: string) {
  const res = await startSession(idToken);
  if (res.error) return res;
  redirect('/admin');
}

export async function signInDev() {
  const res = await startDevSession();
  if (res.error) return res;
  redirect('/admin');
}

export async function signOut() {
  await endSession();
  redirect('/admin/login');
}
