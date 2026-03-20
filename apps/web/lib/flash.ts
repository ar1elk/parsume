import { cookies } from 'next/headers';

const FLASH_COOKIE_NAME = 'flash_message';
const FLASH_MAX_AGE = 10; // seconds — short-lived, read once

export interface FlashMessage {
  type: 'success' | 'error' | 'info';
  message: string;
}

export async function setFlash(flash: FlashMessage): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(FLASH_COOKIE_NAME, JSON.stringify(flash), {
    path: '/',
    maxAge: FLASH_MAX_AGE,
    httpOnly: true,
    sameSite: 'lax',
  });
}

export async function getFlash(): Promise<FlashMessage | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(FLASH_COOKIE_NAME)?.value;
  if (!raw) return null;

  // Delete after reading (one-time flash)
  cookieStore.delete(FLASH_COOKIE_NAME);

  try {
    return JSON.parse(raw) as FlashMessage;
  } catch {
    return null;
  }
}
