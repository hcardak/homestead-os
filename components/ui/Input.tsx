"use client";

import {
  forwardRef,
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  SelectHTMLAttributes,
  ReactNode,
} from "react";

// ============================================
// Base Input Styles
// ============================================

const baseInputStyles = `
  block w-full
  border border-cream-300 bg-white
  text-charcoal-900 placeholder:text-charcoal-400
  transition-colors duration-200
  focus:outline-none focus:border-charcoal-400 focus:ring-2 focus:ring-charcoal-200
  disabled:cursor-not-allowed disabled:bg-cream-50 disabled:text-charcoal-400
`;

const inputSizes = {
  sm: "h-8 px-3 text-sm rounded-sm",
  md: "h-10 px-3 text-sm rounded-sm",
  lg: "h-12 px-4 text-base rounded-sm",
};

const labelStyles = "block text-sm font-medium text-charcoal-700 tracking-wide";
const errorStyles = "border-terracotta-400 focus:border-terracotta-500 focus:ring-terracotta-200";
const helperTextStyles = "mt-1.5 text-sm text-charcoal-500";
const errorTextStyles = "mt-1.5 text-sm text-terracotta-600";

// ============================================
// Input Component
// ============================================

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  error?: string;
  helperText?: string;
  size?: "sm" | "md" | "lg";
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = "",
      label,
      error,
      helperText,
      size = "md",
      leftIcon,
      rightIcon,
      leftAddon,
      rightAddon,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || props.name;
    const hasLeftIcon = !!leftIcon;
    const hasRightIcon = !!rightIcon;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className={`${labelStyles} mb-1.5`}>
            {label}
          </label>
        )}
        <div className="relative flex">
          {leftAddon && (
            <span className="inline-flex items-center px-3 border border-r-0 border-cream-300 bg-cream-50 text-charcoal-500 text-sm rounded-l-sm">
              {leftAddon}
            </span>
          )}
          <div className="relative flex-1">
            {leftIcon && (
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-400">
                {leftIcon}
              </div>
            )}
            <input
              ref={ref}
              id={inputId}
              className={`
                ${baseInputStyles}
                ${inputSizes[size]}
                ${error ? errorStyles : ""}
                ${hasLeftIcon ? "pl-10" : ""}
                ${hasRightIcon ? "pr-10" : ""}
                ${leftAddon ? "rounded-l-none" : ""}
                ${rightAddon ? "rounded-r-none" : ""}
                ${className}
              `}
              aria-invalid={error ? "true" : "false"}
              aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
              {...props}
            />
            {rightIcon && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400">
                {rightIcon}
              </div>
            )}
          </div>
          {rightAddon && (
            <span className="inline-flex items-center px-3 border border-l-0 border-cream-300 bg-cream-50 text-charcoal-500 text-sm rounded-r-sm">
              {rightAddon}
            </span>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className={errorTextStyles}>
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className={helperTextStyles}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

// ============================================
// Textarea Component
// ============================================

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  resize?: "none" | "vertical" | "horizontal" | "both";
}

const resizeClasses = {
  none: "resize-none",
  vertical: "resize-y",
  horizontal: "resize-x",
  both: "resize",
};

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className = "",
      label,
      error,
      helperText,
      resize = "vertical",
      id,
      rows = 4,
      ...props
    },
    ref
  ) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className={`${labelStyles} mb-1.5`}>
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          className={`
            ${baseInputStyles}
            px-3 py-2.5 rounded-sm
            ${resizeClasses[resize]}
            ${error ? errorStyles : ""}
            ${className}
          `}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          {...props}
        />
        {error && (
          <p id={`${inputId}-error`} className={errorTextStyles}>
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className={helperTextStyles}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

// ============================================
// Select Component
// ============================================

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: string;
  error?: string;
  helperText?: string;
  size?: "sm" | "md" | "lg";
  options?: Array<{ value: string; label: string; disabled?: boolean }>;
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className = "",
      label,
      error,
      helperText,
      size = "md",
      options,
      placeholder,
      children,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className={`${labelStyles} mb-1.5`}>
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={inputId}
            className={`
              ${baseInputStyles}
              ${inputSizes[size]}
              appearance-none
              pr-10
              ${error ? errorStyles : ""}
              ${className}
            `}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options
              ? options.map((option) => (
                  <option key={option.value} value={option.value} disabled={option.disabled}>
                    {option.label}
                  </option>
                ))
              : children}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-charcoal-400">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        {error && (
          <p id={`${inputId}-error`} className={errorTextStyles}>
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className={helperTextStyles}>
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = "Select";

// ============================================
// Checkbox Component
// ============================================

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label?: ReactNode;
  description?: string;
  error?: string;
  size?: "sm" | "md" | "lg";
}

const checkboxSizes = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className = "", label, description, error, size = "md", id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="relative">
        <div className="flex items-start gap-3">
          <div className="flex items-center h-5">
            <input
              ref={ref}
              id={inputId}
              type="checkbox"
              className={`
                ${checkboxSizes[size]}
                rounded-sm border-cream-300
                text-charcoal-900
                focus:ring-2 focus:ring-charcoal-200 focus:ring-offset-0
                disabled:cursor-not-allowed disabled:opacity-50
                ${error ? "border-terracotta-400" : ""}
                ${className}
              `}
              aria-invalid={error ? "true" : "false"}
              aria-describedby={error ? `${inputId}-error` : description ? `${inputId}-description` : undefined}
              {...props}
            />
          </div>
          {(label || description) && (
            <div className="flex-1">
              {label && (
                <label htmlFor={inputId} className="text-sm font-medium text-charcoal-900 cursor-pointer">
                  {label}
                </label>
              )}
              {description && (
                <p id={`${inputId}-description`} className="text-sm text-charcoal-500">
                  {description}
                </p>
              )}
            </div>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className={`${errorTextStyles} ml-8`}>
            {error}
          </p>
        )}
      </div>
    );
  }
);

Checkbox.displayName = "Checkbox";

// ============================================
// Radio Component
// ============================================

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label?: ReactNode;
  description?: string;
  size?: "sm" | "md" | "lg";
}

const Radio = forwardRef<HTMLInputElement, RadioProps>(
  ({ className = "", label, description, size = "md", id, ...props }, ref) => {
    const inputId = id || `${props.name}-${props.value}`;

    return (
      <div className="flex items-start gap-3">
        <div className="flex items-center h-5">
          <input
            ref={ref}
            id={inputId}
            type="radio"
            className={`
              ${checkboxSizes[size]}
              border-cream-300
              text-charcoal-900
              focus:ring-2 focus:ring-charcoal-200 focus:ring-offset-0
              disabled:cursor-not-allowed disabled:opacity-50
              ${className}
            `}
            {...props}
          />
        </div>
        {(label || description) && (
          <div className="flex-1">
            {label && (
              <label htmlFor={inputId} className="text-sm font-medium text-charcoal-900 cursor-pointer">
                {label}
              </label>
            )}
            {description && (
              <p className="text-sm text-charcoal-500">{description}</p>
            )}
          </div>
        )}
      </div>
    );
  }
);

Radio.displayName = "Radio";

// ============================================
// Radio Group Component
// ============================================

export interface RadioGroupProps {
  name: string;
  label?: string;
  error?: string;
  helperText?: string;
  options: Array<{
    value: string;
    label: string;
    description?: string;
    disabled?: boolean;
  }>;
  value?: string;
  onChange?: (value: string) => void;
  orientation?: "horizontal" | "vertical";
  className?: string;
}

function RadioGroup({
  name,
  label,
  error,
  helperText,
  options,
  value,
  onChange,
  orientation = "vertical",
  className = "",
}: RadioGroupProps) {
  return (
    <fieldset className={className}>
      {label && <legend className={`${labelStyles} mb-3`}>{label}</legend>}
      <div className={`flex ${orientation === "vertical" ? "flex-col gap-3" : "flex-wrap gap-4"}`}>
        {options.map((option) => (
          <Radio
            key={option.value}
            name={name}
            value={option.value}
            label={option.label}
            description={option.description}
            checked={value === option.value}
            onChange={() => onChange?.(option.value)}
            disabled={option.disabled}
          />
        ))}
      </div>
      {error && <p className={errorTextStyles}>{error}</p>}
      {helperText && !error && <p className={helperTextStyles}>{helperText}</p>}
    </fieldset>
  );
}

// ============================================
// Switch/Toggle Component
// ============================================

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label?: ReactNode;
  description?: string;
  size?: "sm" | "md" | "lg";
}

const switchSizes = {
  sm: { track: "h-5 w-9", thumb: "h-4 w-4", translate: "translate-x-4" },
  md: { track: "h-6 w-11", thumb: "h-5 w-5", translate: "translate-x-5" },
  lg: { track: "h-7 w-14", thumb: "h-6 w-6", translate: "translate-x-7" },
};

const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ className = "", label, description, size = "md", id, checked, ...props }, ref) => {
    const inputId = id || props.name;
    const sizeStyles = switchSizes[size];

    return (
      <div className="flex items-start gap-3">
        <div className="relative inline-flex items-center">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            className="sr-only peer"
            checked={checked}
            {...props}
          />
          <div
            className={`
              ${sizeStyles.track}
              bg-cream-300 rounded-full
              peer-checked:bg-charcoal-900
              peer-focus:ring-2 peer-focus:ring-charcoal-200 peer-focus:ring-offset-2
              peer-disabled:opacity-50 peer-disabled:cursor-not-allowed
              transition-colors duration-200
              cursor-pointer
              ${className}
            `}
            onClick={() => {
              if (!inputId) return;
              const input = document.getElementById(inputId) as HTMLInputElement;
              if (input && !input.disabled) {
                input.click();
              }
            }}
          >
            <div
              className={`
                ${sizeStyles.thumb}
                bg-white rounded-full shadow
                transform transition-transform duration-200
                translate-x-0.5 translate-y-0.5
                ${checked ? sizeStyles.translate : ""}
              `}
            />
          </div>
        </div>
        {(label || description) && (
          <div className="flex-1">
            {label && (
              <label htmlFor={inputId} className="text-sm font-medium text-charcoal-900 cursor-pointer">
                {label}
              </label>
            )}
            {description && (
              <p className="text-sm text-charcoal-500">{description}</p>
            )}
          </div>
        )}
      </div>
    );
  }
);

Switch.displayName = "Switch";

// ============================================
// Form Field Wrapper
// ============================================

interface FormFieldProps {
  children: ReactNode;
  label?: string;
  htmlFor?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  className?: string;
}

function FormField({
  children,
  label,
  htmlFor,
  error,
  helperText,
  required,
  className = "",
}: FormFieldProps) {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className={`${labelStyles} mb-1.5`}>
          {label}
          {required && <span className="text-terracotta-500 ml-1">*</span>}
        </label>
      )}
      {children}
      {error && <p className={errorTextStyles}>{error}</p>}
      {helperText && !error && <p className={helperTextStyles}>{helperText}</p>}
    </div>
  );
}

// ============================================
// Input Group
// ============================================

interface InputGroupProps {
  children: ReactNode;
  className?: string;
}

function InputGroup({ children, className = "" }: InputGroupProps) {
  return (
    <div className={`flex ${className}`}>
      {children}
    </div>
  );
}

export {
  Input,
  Textarea,
  Select,
  Checkbox,
  Radio,
  RadioGroup,
  Switch,
  FormField,
  InputGroup,
};
