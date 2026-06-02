import { render, screen, act } from '@testing-library/react';
import { useWalletBalancePolling } from '@/hooks/useWalletBalancePolling';

describe('useWalletBalancePolling', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function BalancePollingTest({ fetchBalance, interval }: { fetchBalance: () => Promise<number>; interval: number }) {
    const { balance } = useWalletBalancePolling(fetchBalance, interval);
    return <div data-testid="balance">{balance ?? 'loading'}</div>;
  }

  it('starts polling on mount and updates state on each tick', async () => {
    const fetchBalance = jest.fn().mockResolvedValue(100);

    render(<BalancePollingTest fetchBalance={fetchBalance} interval={1000} />);

    expect(fetchBalance).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('balance')).toHaveTextContent('loading');

    await act(async () => {
      jest.advanceTimersByTime(1000);
      await Promise.resolve();
    });

    expect(fetchBalance).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('balance')).toHaveTextContent('100');

    await act(async () => {
      jest.advanceTimersByTime(1000);
      await Promise.resolve();
    });

    expect(fetchBalance).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId('balance')).toHaveTextContent('100');
  });

  it('stops polling on unmount', async () => {
    const fetchBalance = jest.fn().mockResolvedValue(200);
    const { unmount } = render(<BalancePollingTest fetchBalance={fetchBalance} interval={1000} />);

    await act(async () => {
      jest.advanceTimersByTime(1000);
      await Promise.resolve();
    });

    unmount();

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    expect(fetchBalance).toHaveBeenCalledTimes(2);
  });
});
