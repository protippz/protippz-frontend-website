import React, { forwardRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Minimal form primitives styled like the antd v5 defaults they replace
 * (Form.Item vertical, Input, Radio, primary Button). `className` overrides merge.
 */

interface FieldProps {
  label?: ReactNode;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, error, required, className, children }: FieldProps) {
  return (
    <div className={cn("mb-6", className)}>
      {label && (
        <label htmlFor={htmlFor} className="mb-2 inline-flex items-center gap-1 text-sm text-slate-900">
          {required && <span className="text-[#ff4d4f]" aria-hidden="true">*</span>}
          {label}
        </label>
      )}
      {children}
      {error && (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} role="alert" className="mt-1 text-sm text-[#ff4d4f]">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { className, invalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "block h-8 w-full rounded-md border border-[#d9d9d9] bg-white px-[11px] text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400",
        "hover:border-[#4096ff] focus:border-[#4096ff] focus:ring-2 focus:ring-[#0591ff]/10",
        className,
        invalid && "border-[#ff4d4f] hover:border-[#ff4d4f] focus:border-[#ff4d4f] focus:ring-[#ff4d4f]/10",
      )}
      {...props}
    />
  );
});

interface RadioOptionProps {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}

export function RadioOption({ name, value, checked, onChange, children, className }: RadioOptionProps) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2", className)}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="h-4 w-4 shrink-0 cursor-pointer accent-[#1677ff]"
      />
      {children}
    </label>
  );
}

export function PrimaryButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-md bg-[#1677ff] px-4 text-sm text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}
