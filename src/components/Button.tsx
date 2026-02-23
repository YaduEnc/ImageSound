"use client";

import { forwardRef } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-black text-white border border-black hover:bg-zinc-800 active:scale-[0.98]",
  secondary:
    "bg-white text-black border border-zinc-300 hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.98]",
  ghost:
    "bg-transparent text-black border border-transparent hover:bg-zinc-100 active:scale-[0.98]",
  danger:
    "bg-black text-white border border-black hover:bg-red-900 active:scale-[0.98]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      loading = false,
      icon,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled ?? loading}
        className={`
          inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5
          text-sm font-medium transition-all duration-150
          disabled:opacity-50 disabled:pointer-events-none
          ${variantStyles[variant]}
          ${className}
        `}
        {...props}
      >
        {loading ? (
          <span className="h-4 w-4 animate-pulse rounded-full bg-current opacity-70" />
        ) : (
          icon
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
