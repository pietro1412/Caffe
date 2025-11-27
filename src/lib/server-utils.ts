// Server-only utilities
import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { v4 as uuidv4 } from 'uuid';

export async function getSession() {
  return await getServerSession(authOptions);
}

export function generateInviteCode(): string {
  return uuidv4().slice(0, 8).toUpperCase();
}
