import { useEffect, useRef, useState } from 'react';

interface ChannelMessage<T> {
  type: string;
  data: T;
}

interface UseBroadcastChannelReturn<T> {
  message: ChannelMessage<T> | undefined;
  sendMessage: (message: ChannelMessage<T>) => void;
}

export function useBroadcastChannel<T>(
  channelName: string,
): UseBroadcastChannelReturn<T> {
  const [message, setMessage] = useState<ChannelMessage<T>>();
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const channel = new BroadcastChannel(channelName);
    channelRef.current = channel;
    channel.onmessage = (event) => setMessage(event.data);

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [channelName]);

  function sendMessage(message: ChannelMessage<T>) {
    channelRef.current?.postMessage(message);
  }

  return { message, sendMessage };
}
