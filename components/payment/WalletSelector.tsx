import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { WalletSigner } from '@/lib/stellar';

export function WalletSelector({ wallets, onConnect, isLoading }: { wallets: WalletSigner[]; onConnect(wallet: WalletSigner): void; isLoading?: boolean }) {
  const [focusedIndex, setFocusedIndex] = useState(0);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (wallets.length === 0) {
      return;
    }

    if (focusedIndex >= wallets.length) {
      setFocusedIndex(0);
    }
  }, [wallets.length, focusedIndex]);

  const moveFocus = (delta: number) => {
    if (wallets.length === 0) {
      return;
    }

    const nextIndex = (focusedIndex + delta + wallets.length) % wallets.length;
    setFocusedIndex(nextIndex);
    optionRefs.current[nextIndex]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (wallets.length === 0) {
      return;
    }

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      moveFocus(1);
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(-1);
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onConnect(wallets[focusedIndex]);
    }
  };

  const renderWalletLabel = (wallet: WalletSigner) => wallet.name;

  return (
    <div
      role="listbox"
      aria-label="Wallet selector"
      aria-activedescendant={wallets[focusedIndex] ? `wallet-option-${wallets[focusedIndex].name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/gi, '')}` : undefined}
      tabIndex={0}
      className="flex gap-2"
      onKeyDown={handleKeyDown}
    >
      {wallets.map((wallet, index) => {
        const walletId = `wallet-option-${wallet.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/gi, '')}`;
        const isSelected = index === focusedIndex;

        return (
          <button
            key={wallet.name}
            id={walletId}
            ref={(element) => {
              optionRefs.current[index] = element;
            }}
            role="option"
            aria-selected={isSelected}
            data-testid={`wallet-option-${wallet.name.toLowerCase().replace(/\s+/g, '-')}`}
            type="button"
            disabled={isLoading}
            className={`inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet ${isSelected ? 'border-violet bg-violet text-white' : 'border-slate-300 bg-white text-ink hover:bg-slate-50'} ${isLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
            onClick={() => onConnect(wallet)}
          >
            {isLoading ? 'Connecting...' : renderWalletLabel(wallet)}
          </button>
        );
      })}
    </div>
  );
}
