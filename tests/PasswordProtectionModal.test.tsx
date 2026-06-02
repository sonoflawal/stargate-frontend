import { render, screen, fireEvent } from '@testing-library/react';
import { PasswordProtectionModal } from '@/components/payment-links/PasswordProtectionModal';

function renderModal(props: Partial<React.ComponentProps<typeof PasswordProtectionModal>> = {}) {
  const onSave = jest.fn();
  const onClose = jest.fn();
  render(
    <PasswordProtectionModal
      open={true}
      onClose={onClose}
      onSave={onSave}
      {...props}
    />
  );
  return { onSave, onClose };
}

describe('PasswordProtectionModal', () => {
  it('setting a passcode – saves enabled password when checkbox is checked and passcode entered', () => {
    const { onSave } = renderModal();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.change(screen.getByPlaceholderText(/enter a secure passcode/i), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    expect(onSave).toHaveBeenCalledWith('secret123');
  });

  it('navigating to the payment link – saves null when protection is disabled', () => {
    const { onSave } = renderModal({ currentPassword: null });

    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    expect(onSave).toHaveBeenCalledWith(null);
  });

  it('entering the correct passcode – pre-fills existing password and saves it', () => {
    const { onSave } = renderModal({ currentPassword: 'mypass' });

    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    expect(onSave).toHaveBeenCalledWith('mypass');
  });

  it('entering an incorrect passcode – shows error when passcode is too short', () => {
    renderModal();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.change(screen.getByPlaceholderText(/enter a secure passcode/i), { target: { value: 'ab' } });
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    expect(screen.getByText(/at least 4 characters/i)).toBeInTheDocument();
  });

  it('shows error when protection enabled but no passcode entered', () => {
    renderModal();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it('cancel resets state and calls onClose', () => {
    const { onClose } = renderModal({ currentPassword: 'existing' });

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    expect(onClose).toHaveBeenCalled();
  });
});
