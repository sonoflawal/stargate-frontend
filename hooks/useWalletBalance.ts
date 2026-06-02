'use client';

import { useEffect, useState, useRef } from 'react';
import { api } from '@/lib/api';

export interface WalletBalance {
  usdc: string;
  eurc: string;
  xlm: string;
}

/**
 * Hook for polling wallet balances.
 * 
 * @param intervalMs - Polling interval in milliseconds (default: 10000)
 */
export function useWalletBalance(intervalMs: number = 10000) {
  const [balance, setBalance] = useState<WalletBalance>({ usdc: '0', eurc: '0', xlm: '0' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchBalance = async () => {
    try {
      const data = await api.balances.get();
      setBalance(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch balance'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBalance();
    
    timerRef.current = setInterval(fetchBalance, intervalMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [intervalMs]);

  return { balance, loading, error, refetch: fetchBalance };
}
