'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import type { FlashMessage } from '@/lib/flash';

interface FlashToastProps {
  flash: FlashMessage | null;
}

const TOAST_HANDLERS: Record<FlashMessage['type'], (msg: string) => void> = {
  success: (msg) => toast.success(msg),
  error: (msg) => toast.error(msg),
  info: (msg) => toast.info(msg),
};

export default function FlashToast({ flash }: FlashToastProps) {
  useEffect(() => {
    if (!flash) return;
    TOAST_HANDLERS[flash.type](flash.message);
  }, [flash]);

  return null;
}
