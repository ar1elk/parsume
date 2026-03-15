'use client';

import { useEffect, useState } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import {
  USAGE_LOGS_TABLE,
  USAGE_REALTIME_CHANNEL,
} from '@/app/(protected)/dashboard/consts';

interface UsageLogRecord {
  id: string;
  user_id: string;
  endpoint: string;
  created_at: string;
}

interface UseUsageRealtimeProps {
  userId: string;
  initialRequestsUsed: number;
  requestsLimit: number;
}

interface UseUsageRealtimeReturn {
  requestsUsed: number;
}

export function useUsageRealtime({
  userId,
  initialRequestsUsed,
  requestsLimit,
}: UseUsageRealtimeProps): UseUsageRealtimeReturn {
  const [requestsUsed, setRequestsUsed] = useState(initialRequestsUsed);

  // Reset when server-rendered value changes (e.g. navigation, router.refresh)
  useEffect(() => {
    setRequestsUsed(initialRequestsUsed);
  }, [initialRequestsUsed]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(USAGE_REALTIME_CHANNEL)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: USAGE_LOGS_TABLE,
        },
        (payload: RealtimePostgresChangesPayload<UsageLogRecord>) => {
          const record = payload.new as UsageLogRecord;
          if (record.user_id === userId) {
            setRequestsUsed((prev) => Math.min(prev + 1, requestsLimit));
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: USAGE_LOGS_TABLE,
        },
        (payload: RealtimePostgresChangesPayload<UsageLogRecord>) => {
          const record = payload.old as UsageLogRecord;
          if (record.user_id === userId) {
            setRequestsUsed((prev) => Math.max(prev - 1, 0));
          }
        },
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          console.log('[Realtime] Subscribed to usage_logs changes');
        }
        if (status === 'CHANNEL_ERROR') {
          console.error('[Realtime] Channel error:', err);
        }
        if (status === 'TIMED_OUT') {
          console.error('[Realtime] Subscription timed out');
        }
        if (status === 'CLOSED') {
          console.log('[Realtime] Channel closed');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, requestsLimit]);

  return { requestsUsed };
}
