"use client";

import { forwardRef, HTMLAttributes, ReactNode } from "react";

// ============================================
// Divider Component
// ============================================

export interface DividerProps extends HTMLAttributes<HTMLHRElement> {
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "dashed" | "dotted";
  thickness?: "thin" | "medium" | "thick";
  color?: "light" | "medium" | "dark";
  spacing?: "none" | "sm" | "md" | "lg";
  label?: ReactNode;
  labelPosition?: "left" | "center" | "right";
}

const dividerVariants = {
  solid: "border-solid",
  dashed: "border-dashed",
  dotted: "border-dotted",
};

const dividerThickness = {
  thin: "border-t",
  medium: "border-t-2",
  thick: "border-t-4",
};

const dividerVerticalThickness = {
  thin: "border-l",
  medium: "border-l-2",
  thick: "border-l-4",
};

const dividerColors = {
  light: "border-cream-200",
  medium: "border-cream-300",
  dark: "border-charcoal-200",
};

const dividerSpacing = {
  none: "",
  sm: "my-2",
  md: "my-4",
  lg: "my-6",
};

const dividerVerticalSpacing = {
  none: "",
  sm: "mx-2",
  md: "mx-4",
  lg: "mx-6",
};

const labelPositions = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
};

const Divider = forwardRef<HTMLHRElement, DividerProps>(
  (
    {
      className = "",
      orientation = "horizontal",
      variant = "solid",
      thickness = "thin",
      color = "light",
      spacing = "md",
      label,
      labelPosition = "center",
      ...props
    },
    ref
  ) => {
    if (orientation === "vertical") {
      return (
        <hr
          ref={ref}
          className={`
            inline-block h-full min-h-4
            ${dividerVariants[variant]}
            ${dividerVerticalThickness[thickness]}
            ${dividerColors[color]}
            ${dividerVerticalSpacing[spacing]}
            ${className}
          `}
          {...props}
        />
      );
    }

    if (label) {
      return (
        <div
          className={`
            flex items-center
            ${dividerSpacing[spacing]}
            ${labelPositions[labelPosition]}
            ${className}
          `}
        >
          {labelPosition !== "left" && (
            <hr
              className={`
                flex-1
                ${dividerVariants[variant]}
                ${dividerThickness[thickness]}
                ${dividerColors[color]}
              `}
            />
          )}
          <span className="px-3 text-sm text-charcoal-500 font-medium">
            {label}
          </span>
          {labelPosition !== "right" && (
            <hr
              className={`
                flex-1
                ${dividerVariants[variant]}
                ${dividerThickness[thickness]}
                ${dividerColors[color]}
              `}
            />
          )}
        </div>
      );
    }

    return (
      <hr
        ref={ref}
        className={`
          w-full
          ${dividerVariants[variant]}
          ${dividerThickness[thickness]}
          ${dividerColors[color]}
          ${dividerSpacing[spacing]}
          ${className}
        `}
        {...props}
      />
    );
  }
);

Divider.displayName = "Divider";

// ============================================
// Section Divider (Pre-composed)
// ============================================

interface SectionDividerProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

function SectionDivider({
  title,
  subtitle,
  action,
  className = "",
  ...props
}: SectionDividerProps) {
  return (
    <div className={`py-4 ${className}`} {...props}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg text-charcoal-900">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-sm text-charcoal-500">{subtitle}</p>
          )}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
      <Divider spacing="sm" className="mt-3" />
    </div>
  );
}

// ============================================
// Spacer Component
// ============================================

interface SpacerProps extends HTMLAttributes<HTMLDivElement> {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  axis?: "horizontal" | "vertical" | "both";
}

const spacerSizes = {
  xs: { h: "h-1", w: "w-1" },
  sm: { h: "h-2", w: "w-2" },
  md: { h: "h-4", w: "w-4" },
  lg: { h: "h-6", w: "w-6" },
  xl: { h: "h-8", w: "w-8" },
  "2xl": { h: "h-12", w: "w-12" },
};

function Spacer({
  size = "md",
  axis = "both",
  className = "",
  ...props
}: SpacerProps) {
  const sizeStyles = spacerSizes[size];

  return (
    <div
      className={`
        flex-shrink-0
        ${axis === "vertical" || axis === "both" ? sizeStyles.h : ""}
        ${axis === "horizontal" || axis === "both" ? sizeStyles.w : ""}
        ${className}
      `}
      aria-hidden="true"
      {...props}
    />
  );
}

export { Divider, SectionDivider, Spacer };
