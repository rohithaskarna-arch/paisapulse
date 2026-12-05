"use client";

import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SubmitButton({
  children,
  pendingText = "Saving…",
  className,
  variant = "primary",
  size = "md",
  disabled,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  variant?: "primary" | "emerald" | "secondary" | "ghost" | "danger" | "dark";
  size?: "sm" | "md" | "lg" | "icon";
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={cn(buttonClasses({ variant, size, className }))}
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
