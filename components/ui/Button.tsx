import { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  asChild?: boolean;
  children?: ReactNode;
}

export function Button({ className = '', variant = 'primary', asChild = false, children, ...props }: ButtonProps) {
  const baseStyles = 'inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60';
  const variantStyles =
    variant === 'secondary'
      ? 'bg-slate-100 text-ink hover:bg-slate-200'
      : variant === 'ghost'
      ? 'bg-transparent text-ink hover:bg-slate-100'
      : 'bg-violet text-white hover:bg-ocean';

  const Element = asChild ? 'a' : 'button';

  return (
    <Element className={`${baseStyles} ${variantStyles} ${className}`} {...props}>
      {children}
    </Element>
  );
}
