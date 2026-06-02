import { fireEvent, render, screen } from '@testing-library/react';
import { WalletSelector } from '@/components/payment/WalletSelector';
import type { WalletSigner } from '@/lib/stellar';

const mockWallets: WalletSigner[] = [
  {
    name: 'Freighter',
    isAvailable: () => true,
    async getPublicKey() {
      return 'GTESTFREIGHTER';
    },
    async signTransaction(xdr: string, network: 'testnet' | 'mainnet') {
      return 'signed-xdr';
    },
  },
  {
    name: 'Albedo',
    isAvailable: () => true,
    async getPublicKey() {
      return 'GTESTALBEDO';
    },
    async signTransaction(xdr: string, network: 'testnet' | 'mainnet') {
      return 'signed-xdr';
    },
  },
];

describe('WalletSelector', () => {
  it('supports arrow-key navigation and enter selection', () => {
    const onConnect = jest.fn();

    render(<WalletSelector wallets={mockWallets} onConnect={onConnect} isLoading={false} />);

    const listbox = screen.getByRole('listbox', { name: /wallet selector/i });
    const options = screen.getAllByRole('option');

    expect(listbox).toBeInTheDocument();
    expect(options).toHaveLength(2);

    options[0].focus();
    fireEvent.keyDown(listbox, { key: 'ArrowRight' });

    expect(options[1]).toHaveFocus();
    fireEvent.keyDown(listbox, { key: 'Enter' });

    expect(onConnect).toHaveBeenCalledWith(mockWallets[1]);
  });

  it('renders focus outlines and screen reader attributes', () => {
    render(<WalletSelector wallets={mockWallets} onConnect={() => {}} isLoading={false} />);

    const listbox = screen.getByRole('listbox', { name: /wallet selector/i });
    expect(listbox).toHaveAttribute('aria-label', 'Wallet selector');

    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]).toHaveAttribute('aria-selected', 'false');
  });
});
