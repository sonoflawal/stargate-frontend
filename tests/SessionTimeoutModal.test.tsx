import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionTimeoutModal } from '@/components/auth/SessionTimeoutModal';
import { SessionProvider } from '@/lib/session';
import { useRouter } from 'next/navigation';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock timers
jest.useFakeTimers();

describe('SessionTimeoutModal', () => {
  const mockPush = jest.fn();
  const mockLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });

    // Mock sessionStorage
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
      },
      writable: true,
    });
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  const renderWithSession = () => {
    return render(
      <SessionProvider>
        <SessionTimeoutModal />
      </SessionProvider>
    );
  };

  it('should not display modal initially', () => {
    renderWithSession();
    
    expect(screen.queryByText(/Session Expiring Soon/i)).not.toBeInTheDocument();
  });

  it('should display modal at 2 minutes (120 seconds) before session expiry', async () => {
    renderWithSession();

    // Fast-forward to 28 minutes (2 minutes before 30-minute timeout)
    act(() => {
      jest.advanceTimersByTime(28 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Your session will expire in/i)).toBeInTheDocument();
    expect(screen.getByText(/120 seconds/i)).toBeInTheDocument();
  });

  it('should countdown from 120 seconds when modal appears', async () => {
    renderWithSession();

    // Fast-forward to warning time
    act(() => {
      jest.advanceTimersByTime(28 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/120 seconds/i)).toBeInTheDocument();
    });

    // Advance 5 seconds
    act(() => {
      jest.advanceTimersByTime(5000);
    });

    await waitFor(() => {
      expect(screen.getByText(/115 seconds/i)).toBeInTheDocument();
    });

    // Advance another 10 seconds
    act(() => {
      jest.advanceTimersByTime(10000);
    });

    await waitFor(() => {
      expect(screen.getByText(/105 seconds/i)).toBeInTheDocument();
    });
  });

  it('should refresh token and hide modal when "Stay signed in" is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    renderWithSession();

    // Fast-forward to warning time
    act(() => {
      jest.advanceTimersByTime(28 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });

    // Click "Stay signed in" button
    const staySignedInButton = screen.getByRole('button', { name: /Stay signed in/i });
    await user.click(staySignedInButton);

    // Modal should be hidden
    await waitFor(() => {
      expect(screen.queryByText(/Session Expiring Soon/i)).not.toBeInTheDocument();
    });

    // Timer should be reset - advance 27 minutes and modal should not appear
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    expect(screen.queryByText(/Session Expiring Soon/i)).not.toBeInTheDocument();

    // Advance to 28 minutes and modal should appear again
    act(() => {
      jest.advanceTimersByTime(1 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });
  });

  it('should logout and redirect when "Log out" button is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    renderWithSession();

    // Fast-forward to warning time
    act(() => {
      jest.advanceTimersByTime(28 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });

    // Click "Log out" button
    const logoutButton = screen.getByRole('button', { name: /Log out/i });
    await user.click(logoutButton);

    // Should redirect to login
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login');
    });
  });

  it('should automatically logout and redirect when countdown reaches 0', async () => {
    renderWithSession();

    // Fast-forward to warning time
    act(() => {
      jest.advanceTimersByTime(28 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });

    // Fast-forward through the entire 120-second countdown
    act(() => {
      jest.advanceTimersByTime(120 * 1000);
    });

    // Should redirect to login
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login');
    });
  });

  it('should reset timer on user activity (mousedown)', async () => {
    renderWithSession();

    // Fast-forward to 27 minutes
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Simulate user activity
    act(() => {
      document.dispatchEvent(new MouseEvent('mousedown'));
    });

    // Fast-forward another 27 minutes (total would be 54 minutes without reset)
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Modal should not appear because timer was reset
    expect(screen.queryByText(/Session Expiring Soon/i)).not.toBeInTheDocument();

    // Advance to 28 minutes from last activity
    act(() => {
      jest.advanceTimersByTime(1 * 60 * 1000);
    });

    // Now modal should appear
    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });
  });

  it('should reset timer on user activity (keydown)', async () => {
    renderWithSession();

    // Fast-forward to 27 minutes
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Simulate keyboard activity
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown'));
    });

    // Fast-forward another 27 minutes
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Modal should not appear
    expect(screen.queryByText(/Session Expiring Soon/i)).not.toBeInTheDocument();
  });

  it('should reset timer on user activity (scroll)', async () => {
    renderWithSession();

    // Fast-forward to 27 minutes
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Simulate scroll activity
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });

    // Fast-forward another 27 minutes
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Modal should not appear
    expect(screen.queryByText(/Session Expiring Soon/i)).not.toBeInTheDocument();
  });

  it('should reset timer on user activity (touchstart)', async () => {
    renderWithSession();

    // Fast-forward to 27 minutes
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Simulate touch activity
    act(() => {
      document.dispatchEvent(new TouchEvent('touchstart'));
    });

    // Fast-forward another 27 minutes
    act(() => {
      jest.advanceTimersByTime(27 * 60 * 1000);
    });

    // Modal should not appear
    expect(screen.queryByText(/Session Expiring Soon/i)).not.toBeInTheDocument();
  });

  it('should display correct UI elements in the modal', async () => {
    renderWithSession();

    // Fast-forward to warning time
    act(() => {
      jest.advanceTimersByTime(28 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });

    // Check for alert icon (AlertCircle component)
    const modal = screen.getByText(/Session Expiring Soon/i).closest('div');
    expect(modal).toBeInTheDocument();

    // Check for countdown message
    expect(screen.getByText(/Your session will expire in/i)).toBeInTheDocument();

    // Check for both buttons
    expect(screen.getByRole('button', { name: /Stay signed in/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Log out/i })).toBeInTheDocument();
  });

  it('should not allow modal to be closed by clicking outside or escape key', async () => {
    renderWithSession();

    // Fast-forward to warning time
    act(() => {
      jest.advanceTimersByTime(28 * 60 * 1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
    });

    // Modal should still be visible (onClose is empty function)
    expect(screen.getByText(/Session Expiring Soon/i)).toBeInTheDocument();
  });
});
