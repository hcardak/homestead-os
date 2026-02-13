"use client";

import { forwardRef, HTMLAttributes, ReactNode } from "react";

// ============================================
// Badge Component
// ============================================

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "primary" | "success" | "warning" | "danger" | "info" | "outline";
  size?: "sm" | "md" | "lg";
  rounded?: "sm" | "md" | "full";
  dot?: boolean;
  removable?: boolean;
  onRemove?: () => void;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const badgeVariants = {
  default: "bg-cream-200 text-charcoal-700",
  primary: "bg-charcoal-900 text-white",
  success: "bg-sage-100 text-sage-700 border border-sage-200",
  warning: "bg-amber-100 text-amber-700 border border-amber-200",
  danger: "bg-terracotta-100 text-terracotta-700 border border-terracotta-200",
  info: "bg-primary-100 text-primary-700 border border-primary-200",
  outline: "bg-transparent border border-charcoal-300 text-charcoal-700",
};

const badgeSizes = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-xs",
  lg: "px-3 py-1 text-sm",
};

const badgeRounded = {
  sm: "rounded-sm",
  md: "rounded-md",
  full: "rounded-full",
};

const dotColors = {
  default: "bg-charcoal-400",
  primary: "bg-white",
  success: "bg-sage-500",
  warning: "bg-amber-500",
  danger: "bg-terracotta-500",
  info: "bg-primary-500",
  outline: "bg-charcoal-500",
};

const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      className = "",
      variant = "default",
      size = "md",
      rounded = "full",
      dot = false,
      removable = false,
      onRemove,
      leftIcon,
      rightIcon,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={`
          inline-flex items-center gap-1.5
          font-medium tracking-wide
          ${badgeVariants[variant]}
          ${badgeSizes[size]}
          ${badgeRounded[rounded]}
          ${className}
        `}
        {...props}
      >
        {dot && (
          <span className={`h-1.5 w-1.5 rounded-full ${dotColors[variant]}`} />
        )}
        {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
        {removable && (
          <button
            type="button"
            onClick={onRemove}
            className="
              -mr-1 ml-0.5
              flex-shrink-0
              p-0.5
              rounded-full
              hover:bg-black/10
              focus:outline-none focus:ring-1 focus:ring-current
              transition-colors
            "
            aria-label="Remove"
          >
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </span>
    );
  }
);

Badge.displayName = "Badge";

// ============================================
// Status Badge (Pre-composed)
// ============================================

type StatusType = "online" | "offline" | "away" | "busy" | "pending" | "active" | "inactive";

interface StatusBadgeProps extends Omit<BadgeProps, "variant" | "dot"> {
  status: StatusType;
}

const statusConfig: Record<StatusType, { variant: BadgeProps["variant"]; label: string }> = {
  online: { variant: "success", label: "Online" },
  offline: { variant: "default", label: "Offline" },
  away: { variant: "warning", label: "Away" },
  busy: { variant: "danger", label: "Busy" },
  pending: { variant: "warning", label: "Pending" },
  active: { variant: "success", label: "Active" },
  inactive: { variant: "default", label: "Inactive" },
};

function StatusBadge({ status, children, ...props }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <Badge variant={config.variant} dot {...props}>
      {children || config.label}
    </Badge>
  );
}

// ============================================
// Count Badge (For notifications, etc.)
// ============================================

interface CountBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  count: number;
  max?: number;
  variant?: "primary" | "danger";
  size?: "sm" | "md";
}

const countVariants = {
  primary: "bg-charcoal-900 text-white",
  danger: "bg-terracotta-600 text-white",
};

const countSizes = {
  sm: "h-4 min-w-4 text-[10px]",
  md: "h-5 min-w-5 text-xs",
};

function CountBadge({
  count,
  max = 99,
  variant = "danger",
  size = "sm",
  className = "",
  ...props
}: CountBadgeProps) {
  const displayCount = count > max ? `${max}+` : count;

  if (count <= 0) return null;

  return (
    <span
      className={`
        inline-flex items-center justify-center
        px-1 rounded-full
        font-medium
        ${countVariants[variant]}
        ${countSizes[size]}
        ${className}
      `}
      {...props}
    >
      {displayCount}
    </span>
  );
}

// ============================================
// Badge Group
// ============================================

interface BadgeGroupProps extends HTMLAttributes<HTMLDivElement> {
  max?: number;
  overflowVariant?: BadgeProps["variant"];
}

function BadgeGroup({
  max = Infinity,
  overflowVariant = "default",
  children,
  className = "",
  ...props
}: BadgeGroupProps) {
  const childArray = Array.isArray(children) ? children : [children];
  const visibleChildren = childArray.slice(0, max);
  const overflowCount = childArray.length - max;

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`} {...props}>
      {visibleChildren}
      {overflowCount > 0 && (
        <Badge variant={overflowVariant}>+{overflowCount}</Badge>
      )}
    </div>
  );
}

export { Badge, StatusBadge, CountBadge, BadgeGroup };
