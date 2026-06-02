import { renderHook, act, waitFor } from '@testing-library/react';
import { useWalletBalance } from '@/hooks/useWalletBalance';
import { api } from '@/lib/api';

jest.mock('@/lib/api', () => ({
  api: {
    balances: {
      get: jest.fn(),
    },
  },
}));

describe('useWalletBalance', () => {
  const mockBalances = { usdc: '100.00', eurc: '50.00', xlm: '1000.00' };
  const mockBalancesTick = { usdc: '110.00', eurc: '50.00', xlm: '1000.00' };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    (api.balances.get as jest.Mock).mockResolvedValue(mockBalances);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts polling on mount and updates state correctly', async () => {
    const { result } = renderHook(() => useWalletBalance(1000));

    // Initial fetch on mount
    expect(api.balances.get).toHaveBeenCalledTimes(1);
    
    await waitFor(() => {
      expect(result.current.balance).toEqual(mockBalances);
      expect(result.current.loading).toBe(false);
    });

    // Advance time for first tick
    (api.balances.get as jest.Mock).mockResolvedValue(mockBalancesTick);
    
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(api.balances.get).toHaveBeenCalledTimes(2);
    
    await waitFor(() => {
      expect(result.current.balance).toEqual(mockBalancesTick);
    });
  });

  it('stops polling on unmount', async () => {
    const { unmount } = renderHook(() => useWalletBalance(1000));

    expect(api.balances.get).toHaveBeenCalledTimes(1);

    unmount();

    act(() => {
      jest.advanceTimersByTime(3000);
    });

    // Should not have been called again after unmount
    expect(api.balances.get).toHaveBeenCalledTimes(1);
  });

  it('updates state correctly on each tick', async () => {
    const { result } = renderHook(() => useWalletBalance(1000));

    await waitFor(() => expect(result.current.loading).toBe(false));

    // Tick 1
    (api.balances.get as jest.Mock).mockResolvedValue({ ...mockBalances, usdc: '101.00' });
    act(() => { jest.advanceTimersByTime(1000); });
    await waitFor(() => expect(result.current.balance.usdc).toBe('101.00'));

    // Tick 2
    (api.balances.get as jest.Mock).mockResolvedValue({ ...mockBalances, usdc: '102.00' });
    act(() => { jest.advanceTimersByTime(1000); });
    await waitFor(() => expect(result.current.balance.usdc).toBe('102.00'));

    expect(api.balances.get).toHaveBeenCalledTimes(3);
  });
});
