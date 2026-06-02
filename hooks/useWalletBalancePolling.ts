import { useEffect, useRef, useState } from 'react';

export function useWalletBalancePolling(fetchBalance: () => Promise<number>, interval = 1000) {
  const [balance, setBalance] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function tick() {
      try {
        const nextBalance = await fetchBalance();
        if (isMounted) {
          setBalance(nextBalance);
        }
      } catch {
        // ignore polling errors and retry on the next interval
      }
    }

    tick();
    timerRef.current = setInterval(tick, interval);

    return () => {
      isMounted = false;
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [fetchBalance, interval]);

  return { balance };
}
