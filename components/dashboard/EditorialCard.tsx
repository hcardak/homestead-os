import { ReactNode } from "react";

interface EditorialCardProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "elevated" | "outlined" | "filled";
  padding?: "none" | "sm" | "md" | "lg";
}

const variants = {
  default: "bg-white shadow-editorial",
  elevated: "bg-white shadow-editorial-lg",
  outlined: "bg-white border border-cream-300",
  filled: "bg-cream-50",
};

const paddings = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

export function EditorialCard({
  children,
  className = "",
  variant = "default",
  padding = "md",
}: EditorialCardProps) {
  return (
    <div className={`rounded-sm ${variants[variant]} ${paddings[padding]} ${className}`}>
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, action, className = "" }: CardHeaderProps) {
  return (
    <div className={`flex items-start justify-between ${className}`}>
      <div>
        <h3 className="font-serif text-xl text-charcoal-900">{title}</h3>
        {subtitle && (
          <p className="mt-1 text-sm text-charcoal-500">{subtitle}</p>
        )}
      </div>
      {action && <div className="ml-4">{action}</div>}
    </div>
  );
}

interface CardContentProps {
  children: ReactNode;
  className?: string;
}

export function CardContent({ children, className = "" }: CardContentProps) {
  return <div className={`mt-4 ${className}`}>{children}</div>;
}

interface CardFooterProps {
  children: ReactNode;
  className?: string;
}

export function CardFooter({ children, className = "" }: CardFooterProps) {
  return (
    <div className={`mt-6 border-t border-cream-200 pt-4 ${className}`}>
      {children}
    </div>
  );
}
