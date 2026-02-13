"use client";

import { forwardRef, HTMLAttributes, ImgHTMLAttributes, ReactNode } from "react";

// ============================================
// Avatar Component
// ============================================

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  shape?: "circle" | "rounded";
  fallback?: ReactNode;
  status?: "online" | "offline" | "away" | "busy";
}

const avatarSizes = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-sm",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-lg",
  "2xl": "h-20 w-20 text-xl",
};

const avatarShapes = {
  circle: "rounded-full",
  rounded: "rounded-sm",
};

const statusColors = {
  online: "bg-sage-500",
  offline: "bg-charcoal-300",
  away: "bg-amber-400",
  busy: "bg-terracotta-500",
};

const statusSizes = {
  xs: "h-1.5 w-1.5 ring-1",
  sm: "h-2 w-2 ring-1",
  md: "h-2.5 w-2.5 ring-2",
  lg: "h-3 w-3 ring-2",
  xl: "h-3.5 w-3.5 ring-2",
  "2xl": "h-4 w-4 ring-2",
};

// Generate initials from name
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// Generate consistent color from string
function getColorFromString(str: string): string {
  const colors = [
    "bg-primary-200 text-primary-700",
    "bg-sage-200 text-sage-700",
    "bg-terracotta-200 text-terracotta-700",
    "bg-charcoal-200 text-charcoal-700",
    "bg-cream-300 text-charcoal-700",
    "bg-amber-200 text-amber-700",
  ];

  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
}

const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  (
    {
      className = "",
      src,
      alt,
      name,
      size = "md",
      shape = "circle",
      fallback,
      status,
      ...props
    },
    ref
  ) => {
    const initials = name ? getInitials(name) : "";
    const colorClass = name ? getColorFromString(name) : "bg-cream-200 text-charcoal-600";

    return (
      <div
        ref={ref}
        className={`relative inline-flex ${className}`}
        {...props}
      >
        <div
          className={`
            inline-flex items-center justify-center
            overflow-hidden
            font-medium
            ${avatarSizes[size]}
            ${avatarShapes[shape]}
            ${!src ? colorClass : "bg-cream-100"}
          `}
        >
          {src ? (
            <img
              src={src}
              alt={alt || name || "Avatar"}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : fallback ? (
            fallback
          ) : initials ? (
            <span>{initials}</span>
          ) : (
            <svg
              className="h-1/2 w-1/2 text-charcoal-400"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          )}
        </div>

        {status && (
          <span
            className={`
              absolute bottom-0 right-0
              ${statusSizes[size]}
              ${statusColors[status]}
              ${shape === "circle" ? "rounded-full" : "rounded-sm"}
              ring-white
            `}
          />
        )}
      </div>
    );
  }
);

Avatar.displayName = "Avatar";

// ============================================
// Avatar Group
// ============================================

interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  max?: number;
  size?: AvatarProps["size"];
  shape?: AvatarProps["shape"];
}

const groupOverlapSizes = {
  xs: "-ml-1.5",
  sm: "-ml-2",
  md: "-ml-2.5",
  lg: "-ml-3",
  xl: "-ml-4",
  "2xl": "-ml-5",
};

function AvatarGroup({
  max = 5,
  size = "md",
  shape = "circle",
  children,
  className = "",
  ...props
}: AvatarGroupProps) {
  const childArray = Array.isArray(children) ? children : [children];
  const visibleChildren = childArray.slice(0, max);
  const overflowCount = childArray.length - max;

  return (
    <div
      className={`flex items-center ${className}`}
      {...props}
    >
      {visibleChildren.map((child, index) => (
        <div
          key={index}
          className={`
            ${index > 0 ? groupOverlapSizes[size] : ""}
            ring-2 ring-white
            ${shape === "circle" ? "rounded-full" : "rounded-sm"}
          `}
        >
          {child}
        </div>
      ))}

      {overflowCount > 0 && (
        <div
          className={`
            ${groupOverlapSizes[size]}
            inline-flex items-center justify-center
            ${avatarSizes[size]}
            ${avatarShapes[shape]}
            bg-cream-200 text-charcoal-600
            font-medium
            ring-2 ring-white
          `}
        >
          +{overflowCount}
        </div>
      )}
    </div>
  );
}

// ============================================
// Avatar with Name
// ============================================

interface AvatarWithNameProps extends AvatarProps {
  subtitle?: string;
  reverse?: boolean;
}

function AvatarWithName({
  name,
  subtitle,
  reverse = false,
  size = "md",
  ...avatarProps
}: AvatarWithNameProps) {
  const textSizes = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-sm",
    lg: "text-base",
    xl: "text-lg",
    "2xl": "text-xl",
  };

  const subtitleSizes = {
    xs: "text-[10px]",
    sm: "text-xs",
    md: "text-xs",
    lg: "text-sm",
    xl: "text-base",
    "2xl": "text-lg",
  };

  return (
    <div className={`flex items-center gap-3 ${reverse ? "flex-row-reverse" : ""}`}>
      <Avatar name={name} size={size} {...avatarProps} />
      <div className={reverse ? "text-right" : ""}>
        <p className={`font-medium text-charcoal-900 ${textSizes[size]}`}>
          {name}
        </p>
        {subtitle && (
          <p className={`text-charcoal-500 ${subtitleSizes[size]}`}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export { Avatar, AvatarGroup, AvatarWithName };
