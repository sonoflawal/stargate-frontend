import { renderHook, act, waitFor } from '@testing-library/react';
import { useInvoiceStatus } from '@/hooks/useInvoiceStatus';

type ESHandler = { onmessage: ((e: MessageEvent) => void) | null; onerror: (() => void) | null };

function makeES(): ESHandler & { close: jest.Mock } {
  return { onmessage: null, onerror: null, close: jest.fn() };
}

let esInstances: ReturnType<typeof makeES>[] = [];

beforeEach(() => {
  esInstances = [];
  (global as any).EventSource = jest.fn(() => {
    const es = makeES();
    esInstances.push(es);
    return es;
  });
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  delete (global as any).EventSource;
});

it('appends new transactions – updates status from SSE message', async () => {
  const { result } = renderHook(() => useInvoiceStatus('inv-1'));

  act(() => {
    esInstances[0].onmessage!({ data: JSON.stringify({ status: 'paid', paid_at: '2024-01-01T01:00:00Z' }) } as MessageEvent);
  });

  await waitFor(() => {
    expect(result.current.status).toBe('paid');
    expect(result.current.paidAt).toBe('2024-01-01T01:00:00Z');
    expect(result.current.loading).toBe(false);
  });
});

it('closes the EventSource on terminal status', async () => {
  const { result } = renderHook(() => useInvoiceStatus('inv-1'));

  act(() => {
    esInstances[0].onmessage!({ data: JSON.stringify({ status: 'expired' }) } as MessageEvent);
  });

  await waitFor(() => expect(result.current.status).toBe('expired'));
  expect(esInstances[0].close).toHaveBeenCalled();
});

it('handles reconnection – schedules retry on error', async () => {
  renderHook(() => useInvoiceStatus('inv-1'));

  act(() => { esInstances[0].onerror!(); });
  act(() => { jest.runAllTimers(); });

  await waitFor(() => expect(esInstances.length).toBe(2));
});

it('sets error after max reconnects exceeded', async () => {
  const { result } = renderHook(() => useInvoiceStatus('inv-1'));

  for (let i = 0; i < 8; i++) {
    act(() => { esInstances[i].onerror!(); });
    if (i < 7) act(() => { jest.runAllTimers(); });
  }

  await waitFor(() => expect(result.current.error).toBe('Connection lost'));
});
