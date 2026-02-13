"use client";

import {
  forwardRef,
  Fragment,
  HTMLAttributes,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { createPortal } from "react-dom";

// ============================================
// Modal Overlay
// ============================================

interface ModalOverlayProps extends HTMLAttributes<HTMLDivElement> {
  isOpen: boolean;
  onClose?: () => void;
}

const ModalOverlay = forwardRef<HTMLDivElement, ModalOverlayProps>(
  ({ isOpen, onClose, className = "", ...props }, ref) => {
    if (!isOpen) return null;

    return (
      <div
        ref={ref}
        className={`
          fixed inset-0 z-50
          bg-charcoal-900/60 backdrop-blur-sm
          transition-opacity duration-200
          ${className}
        `}
        onClick={onClose}
        aria-hidden="true"
        {...props}
      />
    );
  }
);

ModalOverlay.displayName = "ModalOverlay";

// ============================================
// Modal Container
// ============================================

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  initialFocus?: React.RefObject<HTMLElement>;
  className?: string;
}

const modalSizes = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  full: "max-w-4xl",
};

const Modal = forwardRef<HTMLDivElement, ModalProps>(
  (
    {
      isOpen,
      onClose,
      children,
      size = "md",
      closeOnOverlayClick = true,
      closeOnEscape = true,
      initialFocus,
      className = "",
    },
    ref
  ) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const previousActiveElement = useRef<HTMLElement | null>(null);

    // Handle escape key
    const handleEscape = useCallback(
      (event: KeyboardEvent) => {
        if (event.key === "Escape" && closeOnEscape) {
          onClose();
        }
      },
      [closeOnEscape, onClose]
    );

    // Trap focus within modal
    const handleTabKey = useCallback((event: KeyboardEvent) => {
      if (event.key !== "Tab" || !modalRef.current) return;

      const focusableElements = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement?.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement?.focus();
      }
    }, []);

    // Setup event listeners and focus management
    useEffect(() => {
      if (isOpen) {
        previousActiveElement.current = document.activeElement as HTMLElement;
        document.addEventListener("keydown", handleEscape);
        document.addEventListener("keydown", handleTabKey);
        document.body.style.overflow = "hidden";

        // Focus initial element or first focusable
        setTimeout(() => {
          if (initialFocus?.current) {
            initialFocus.current.focus();
          } else {
            const firstFocusable = modalRef.current?.querySelector(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            ) as HTMLElement;
            firstFocusable?.focus();
          }
        }, 0);

        return () => {
          document.removeEventListener("keydown", handleEscape);
          document.removeEventListener("keydown", handleTabKey);
          document.body.style.overflow = "";
          previousActiveElement.current?.focus();
        };
      }
    }, [isOpen, handleEscape, handleTabKey, initialFocus]);

    if (!isOpen) return null;

    const handleOverlayClick = () => {
      if (closeOnOverlayClick) {
        onClose();
      }
    };

    const modalContent = (
      <Fragment>
        <ModalOverlay isOpen={isOpen} onClose={handleOverlayClick} />
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            ref={modalRef}
            className={`
              relative w-full ${modalSizes[size]}
              bg-white rounded-sm
              shadow-editorial-lg
              transform transition-all duration-200
              animate-in fade-in zoom-in-95
              ${className}
            `}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </div>
        </div>
      </Fragment>
    );

    // Render in portal
    if (typeof window !== "undefined") {
      return createPortal(modalContent, document.body);
    }

    return null;
  }
);

Modal.displayName = "Modal";

// ============================================
// Modal Header
// ============================================

interface ModalHeaderProps extends HTMLAttributes<HTMLDivElement> {
  onClose?: () => void;
  showCloseButton?: boolean;
}

const ModalHeader = forwardRef<HTMLDivElement, ModalHeaderProps>(
  ({ className = "", children, onClose, showCloseButton = true, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          flex items-start justify-between gap-4
          px-6 pt-6 pb-4
          border-b border-cream-200
          ${className}
        `}
        {...props}
      >
        <div className="flex-1">{children}</div>
        {showCloseButton && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="
              flex-shrink-0
              -mr-2 -mt-2 p-2
              rounded-sm
              text-charcoal-400 hover:text-charcoal-600
              hover:bg-cream-100
              transition-colors
              focus:outline-none focus:ring-2 focus:ring-charcoal-300
            "
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    );
  }
);

ModalHeader.displayName = "ModalHeader";

// ============================================
// Modal Title
// ============================================

interface ModalTitleProps extends HTMLAttributes<HTMLHeadingElement> {}

const ModalTitle = forwardRef<HTMLHeadingElement, ModalTitleProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <h2
        ref={ref}
        className={`font-serif text-xl text-charcoal-900 ${className}`}
        {...props}
      >
        {children}
      </h2>
    );
  }
);

ModalTitle.displayName = "ModalTitle";

// ============================================
// Modal Description
// ============================================

interface ModalDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {}

const ModalDescription = forwardRef<HTMLParagraphElement, ModalDescriptionProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <p
        ref={ref}
        className={`mt-1 text-sm text-charcoal-500 ${className}`}
        {...props}
      >
        {children}
      </p>
    );
  }
);

ModalDescription.displayName = "ModalDescription";

// ============================================
// Modal Body
// ============================================

interface ModalBodyProps extends HTMLAttributes<HTMLDivElement> {}

const ModalBody = forwardRef<HTMLDivElement, ModalBodyProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`px-6 py-4 ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

ModalBody.displayName = "ModalBody";

// ============================================
// Modal Footer
// ============================================

interface ModalFooterProps extends HTMLAttributes<HTMLDivElement> {
  align?: "left" | "center" | "right" | "between";
}

const footerAlignments = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
  between: "justify-between",
};

const ModalFooter = forwardRef<HTMLDivElement, ModalFooterProps>(
  ({ className = "", align = "right", children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          flex items-center gap-3
          ${footerAlignments[align]}
          px-6 py-4
          border-t border-cream-200
          bg-cream-50/50
          rounded-b-sm
          ${className}
        `}
        {...props}
      >
        {children}
      </div>
    );
  }
);

ModalFooter.displayName = "ModalFooter";

// ============================================
// Confirmation Dialog (Pre-composed)
// ============================================

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "danger";
  loading?: boolean;
}

function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "default",
  loading = false,
}: ConfirmDialogProps) {
  const confirmButtonStyles = {
    default: `
      bg-charcoal-900 text-white
      hover:bg-charcoal-800
      focus:ring-charcoal-500
    `,
    danger: `
      bg-terracotta-600 text-white
      hover:bg-terracotta-700
      focus:ring-terracotta-500
    `,
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <ModalHeader onClose={onClose}>
        <ModalTitle>{title}</ModalTitle>
        {description && <ModalDescription>{description}</ModalDescription>}
      </ModalHeader>
      <ModalFooter>
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="
            px-4 py-2 text-sm font-medium
            text-charcoal-700
            hover:bg-cream-100
            rounded-sm
            transition-colors
            focus:outline-none focus:ring-2 focus:ring-charcoal-300
            disabled:opacity-50
          "
        >
          {cancelText}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`
            px-4 py-2 text-sm font-medium
            rounded-sm
            transition-colors
            focus:outline-none focus:ring-2 focus:ring-offset-2
            disabled:opacity-50
            ${confirmButtonStyles[variant]}
          `}
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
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
              {confirmText}
            </span>
          ) : (
            confirmText
          )}
        </button>
      </ModalFooter>
    </Modal>
  );
}

// ============================================
// Alert Dialog (Pre-composed)
// ============================================

interface AlertDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  buttonText?: string;
  variant?: "info" | "success" | "warning" | "error";
}

function AlertDialog({
  isOpen,
  onClose,
  title,
  description,
  buttonText = "OK",
  variant = "info",
}: AlertDialogProps) {
  const iconStyles = {
    info: "bg-primary-100 text-primary-600",
    success: "bg-sage-100 text-sage-600",
    warning: "bg-amber-100 text-amber-600",
    error: "bg-terracotta-100 text-terracotta-600",
  };

  const icons = {
    info: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    success: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    warning: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
    ),
    error: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <ModalBody className="pt-6">
        <div className="flex flex-col items-center text-center">
          <div className={`mb-4 p-3 rounded-full ${iconStyles[variant]}`}>
            {icons[variant]}
          </div>
          <h3 className="font-serif text-lg text-charcoal-900">{title}</h3>
          {description && (
            <p className="mt-2 text-sm text-charcoal-500">{description}</p>
          )}
        </div>
      </ModalBody>
      <ModalFooter align="center">
        <button
          type="button"
          onClick={onClose}
          className="
            px-6 py-2 text-sm font-medium
            bg-charcoal-900 text-white
            hover:bg-charcoal-800
            rounded-sm
            transition-colors
            focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-charcoal-500
          "
        >
          {buttonText}
        </button>
      </ModalFooter>
    </Modal>
  );
}

export {
  Modal,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalBody,
  ModalFooter,
  ConfirmDialog,
  AlertDialog,
};
