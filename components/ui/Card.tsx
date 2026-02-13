"use client";

import { forwardRef, HTMLAttributes, ReactNode } from "react";

// ============================================
// Card Container
// ============================================

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "outlined" | "ghost" | "interactive";
  padding?: "none" | "sm" | "md" | "lg";
  rounded?: "none" | "sm" | "md" | "lg";
}

const cardVariants = {
  default: `
    bg-white border border-cream-200
    shadow-editorial
  `,
  elevated: `
    bg-white
    shadow-editorial-lg
  `,
  outlined: `
    bg-transparent border border-cream-300
  `,
  ghost: `
    bg-cream-50/50
  `,
  interactive: `
    bg-white border border-cream-200
    shadow-editorial
    transition-all duration-200
    hover:shadow-editorial-md hover:border-cream-300
    cursor-pointer
  `,
};

const cardPaddings = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

const cardRounded = {
  none: "",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
};

const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className = "",
      variant = "default",
      padding = "md",
      rounded = "sm",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={`
          ${cardVariants[variant]}
          ${cardPaddings[padding]}
          ${cardRounded[rounded]}
          ${className}
        `}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

// ============================================
// Card Header
// ============================================

interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  divider?: boolean;
}

const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className = "", title, subtitle, action, divider = false, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          flex items-start justify-between gap-4
          ${divider ? "pb-4 mb-4 border-b border-cream-200" : ""}
          ${className}
        `}
        {...props}
      >
        {(title || subtitle) ? (
          <div>
            {title && (
              <h3 className="font-serif text-lg text-charcoal-900">{title}</h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-sm text-charcoal-500">{subtitle}</p>
            )}
          </div>
        ) : (
          children
        )}
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
    );
  }
);

CardHeader.displayName = "CardHeader";

// ============================================
// Card Body
// ============================================

interface CardBodyProps extends HTMLAttributes<HTMLDivElement> {}

const CardBody = forwardRef<HTMLDivElement, CardBodyProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <div ref={ref} className={className} {...props}>
        {children}
      </div>
    );
  }
);

CardBody.displayName = "CardBody";

// ============================================
// Card Footer
// ============================================

interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  divider?: boolean;
  align?: "left" | "center" | "right" | "between";
}

const footerAlignments = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
  between: "justify-between",
};

const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className = "", divider = false, align = "right", children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          flex items-center gap-3
          ${footerAlignments[align]}
          ${divider ? "pt-4 mt-4 border-t border-cream-200" : ""}
          ${className}
        `}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardFooter.displayName = "CardFooter";

// ============================================
// Card Image
// ============================================

interface CardImageProps extends HTMLAttributes<HTMLDivElement> {
  src: string;
  alt: string;
  aspectRatio?: "auto" | "square" | "video" | "wide";
  position?: "top" | "bottom";
}

const aspectRatios = {
  auto: "",
  square: "aspect-square",
  video: "aspect-video",
  wide: "aspect-[2/1]",
};

const CardImage = forwardRef<HTMLDivElement, CardImageProps>(
  (
    {
      className = "",
      src,
      alt,
      aspectRatio = "video",
      position = "top",
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={`
          ${aspectRatios[aspectRatio]}
          ${position === "top" ? "-mx-6 -mt-6 mb-4 first:rounded-t-sm overflow-hidden" : "-mx-6 -mb-6 mt-4 last:rounded-b-sm overflow-hidden"}
          ${className}
        `}
        {...props}
      >
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
);

CardImage.displayName = "CardImage";

// ============================================
// Feature Card (Pre-composed variant)
// ============================================

interface FeatureCardProps extends HTMLAttributes<HTMLDivElement> {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

function FeatureCard({
  className = "",
  icon,
  title,
  description,
  action,
  ...props
}: FeatureCardProps) {
  return (
    <Card variant="default" className={className} {...props}>
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-sm bg-cream-100 text-charcoal-600">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-lg text-charcoal-900">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-charcoal-500 leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

// ============================================
// Stat Card (Pre-composed variant)
// ============================================

interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  change?: {
    value: string | number;
    type: "increase" | "decrease" | "neutral";
  };
  icon?: ReactNode;
}

function StatCard({
  className = "",
  label,
  value,
  change,
  icon,
  ...props
}: StatCardProps) {
  const changeColors = {
    increase: "text-sage-600",
    decrease: "text-terracotta-600",
    neutral: "text-charcoal-500",
  };

  const changeIcons = {
    increase: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
      </svg>
    ),
    decrease: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    ),
    neutral: null,
  };

  return (
    <Card variant="default" className={className} {...props}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-charcoal-500 uppercase tracking-wider">
            {label}
          </p>
          <p className="mt-2 font-serif text-3xl text-charcoal-900">{value}</p>
          {change && (
            <div className={`mt-2 flex items-center gap-1 text-sm ${changeColors[change.type]}`}>
              {changeIcons[change.type]}
              <span>{change.value}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cream-100 text-charcoal-500">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

export { Card, CardHeader, CardBody, CardFooter, CardImage, FeatureCard, StatCard };
