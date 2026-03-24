'use client';

import {
  SUPABASE_SCHEMA,
  USAGE_LOGS_TABLE,
  USAGE_REALTIME_CHANNEL,
} from '@/app/(protected)/dashboard/consts';
import { createClient } from '@/lib/supabase/client';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

interface UsageLogRecord {
  id: string;
  user_id: string;
  endpoint: string;
  created_at: string;
}

interface UseUsageRealtimeProps {
  userId: string;
  initialRequestsUsed: number;
}

interface UseUsageRealtimeReturn {
  requestsUsed: number;
}

export function useUsageRealtime({
  userId,
  initialRequestsUsed,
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
          schema: SUPABASE_SCHEMA,
          table: USAGE_LOGS_TABLE,
        },
        (payload: RealtimePostgresChangesPayload<UsageLogRecord>) => {
          const record = payload.new as UsageLogRecord;
          if (record.user_id === userId) {
            setRequestsUsed((prev) => prev + 1);
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: SUPABASE_SCHEMA,
          table: USAGE_LOGS_TABLE,
        },
        (payload: RealtimePostgresChangesPayload<UsageLogRecord>) => {
          const record = payload.old as UsageLogRecord;
          if (record.user_id === userId) {
            setRequestsUsed((prev) => Math.max(prev - 1, 0));
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return { requestsUsed };
}
