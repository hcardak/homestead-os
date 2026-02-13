"use client";

import { ButtonHTMLAttributes, forwardRef, ReactNode } from "react";

// ============================================
// Types
// ============================================

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

// ============================================
// Styles
// ============================================

const baseStyles = `
  inline-flex items-center justify-center
  font-medium tracking-wide
  transition-all duration-200 ease-out
  focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-cream-50
  disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none
  select-none
`;

const variants = {
  primary: `
    bg-charcoal-900 text-white
    hover:bg-charcoal-800
    active:bg-charcoal-950
    focus:ring-charcoal-500
    shadow-editorial hover:shadow-editorial-md
  `,
  secondary: `
    bg-cream-200 text-charcoal-800
    hover:bg-cream-300
    active:bg-cream-400
    focus:ring-cream-400
  `,
  outline: `
    border border-charcoal-300 bg-transparent text-charcoal-700
    hover:bg-charcoal-50 hover:border-charcoal-400
    active:bg-charcoal-100
    focus:ring-charcoal-400
  `,
  ghost: `
    bg-transparent text-charcoal-600
    hover:bg-cream-100 hover:text-charcoal-900
    active:bg-cream-200
    focus:ring-charcoal-300
  `,
  danger: `
    bg-terracotta-600 text-white
    hover:bg-terracotta-700
    active:bg-terracotta-800
    focus:ring-terracotta-500
    shadow-editorial hover:shadow-editorial-md
  `,
  link: `
    bg-transparent text-charcoal-700 underline-offset-4
    hover:underline hover:text-charcoal-900
    focus:ring-0 focus:ring-offset-0
    p-0 h-auto
  `,
};

const sizes = {
  xs: "h-7 px-2.5 text-xs rounded",
  sm: "h-8 px-3 text-sm rounded-sm",
  md: "h-10 px-4 text-sm rounded-sm",
  lg: "h-11 px-5 text-base rounded-sm",
  xl: "h-12 px-6 text-base rounded-sm",
};

const iconSizes = {
  xs: "h-3.5 w-3.5",
  sm: "h-4 w-4",
  md: "h-4 w-4",
  lg: "h-5 w-5",
  xl: "h-5 w-5",
};

// ============================================
// Component
// ============================================

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "primary",
      size = "md",
      fullWidth = false,
      loading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        className={`
          ${baseStyles}
          ${variants[variant]}
          ${sizes[size]}
          ${fullWidth ? "w-full" : ""}
          ${className}
        `}
        disabled={isDisabled}
        {...props}
      >
        {/* Loading spinner */}
        {loading && (
          <svg
            className={`animate-spin ${iconSizes[size]} ${children ? "mr-2" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}

        {/* Left icon */}
        {!loading && leftIcon && (
          <span className={`${iconSizes[size]} ${children ? "mr-2" : ""}`}>
            {leftIcon}
          </span>
        )}

        {/* Children */}
        {children}

        {/* Right icon */}
        {rightIcon && (
          <span className={`${iconSizes[size]} ${children ? "ml-2" : ""}`}>
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

// ============================================
// Icon Button Variant
// ============================================

export interface IconButtonProps extends Omit<ButtonProps, "leftIcon" | "rightIcon" | "children"> {
  icon: ReactNode;
  "aria-label": string;
}

const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className = "", size = "md", icon, ...props }, ref) => {
    const iconButtonSizes = {
      xs: "h-7 w-7",
      sm: "h-8 w-8",
      md: "h-10 w-10",
      lg: "h-11 w-11",
      xl: "h-12 w-12",
    };

    return (
      <Button
        ref={ref}
        size={size}
        className={`${iconButtonSizes[size]} p-0 ${className}`}
        {...props}
      >
        <span className={iconSizes[size]}>{icon}</span>
      </Button>
    );
  }
);

IconButton.displayName = "IconButton";

// ============================================
// Button Group
// ============================================

interface ButtonGroupProps {
  children: ReactNode;
  attached?: boolean;
  className?: string;
}

function ButtonGroup({ children, attached = false, className = "" }: ButtonGroupProps) {
  return (
    <div
      className={`
        inline-flex
        ${attached ? "[&>button]:rounded-none [&>button:first-child]:rounded-l-sm [&>button:last-child]:rounded-r-sm [&>button:not(:last-child)]:border-r-0" : "gap-2"}
        ${className}
      `}
      role="group"
    >
      {children}
    </div>
  );
}

export { Button, IconButton, ButtonGroup };
