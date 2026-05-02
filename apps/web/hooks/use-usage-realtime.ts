'use client';

import {
  USAGE_LOGS_TABLE,
  USAGE_REALTIME_CHANNEL,
  USAGE_ROLLBACK_CHANNEL,
  USAGE_ROLLBACK_EVENT,
} from '@/app/(protected)/dashboard/consts';
import { SUPABASE_SCHEMA } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from '@supabase/supabase-js';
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
  const [prevInitial, setPrevInitial] = useState(initialRequestsUsed);

  // Reset when server-rendered value changes (e.g. navigation, router.refresh).
  // Adjust state during render — recommended over useEffect for prop-derived resets.
  if (initialRequestsUsed !== prevInitial) {
    setPrevInitial(initialRequestsUsed);
    setRequestsUsed(initialRequestsUsed);
  }

  useEffect(() => {
    const supabase = createClient();
    let channel: RealtimeChannel | null = null;
    let rollbackChannel: RealtimeChannel | null = null;
    let cancelled = false;

    async function subscribe() {
      // Get the authenticated user's JWT so Realtime connects with their
      // identity. Without this, the websocket uses the anon key and RLS
      // filters out all events.
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;

      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }

      const userFilter = `user_id=eq.${userId}`;

      channel = supabase
        .channel(USAGE_REALTIME_CHANNEL)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: SUPABASE_SCHEMA,
            table: USAGE_LOGS_TABLE,
            filter: userFilter,
          },
          (payload: RealtimePostgresChangesPayload<UsageLogRecord>) => {
            const record = payload.new as UsageLogRecord;
            if (record?.user_id === userId) {
              setRequestsUsed((prev) => prev + 1);
            }
          },
        )
        .subscribe();

      // Listen for rollback broadcasts from the API (SECURITY DEFINER RPCs
      // don't trigger postgres_changes for the authenticated user).
      rollbackChannel = supabase
        .channel(`${USAGE_ROLLBACK_CHANNEL}:${userId}`)
        .on('broadcast', { event: USAGE_ROLLBACK_EVENT }, () => {
          setRequestsUsed((prev) => Math.max(prev - 1, 0));
        })
        .subscribe();
    }

    void subscribe();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
      if (rollbackChannel) supabase.removeChannel(rollbackChannel);
    };
  }, [userId]);

  return { requestsUsed };
}
