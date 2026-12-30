"use client";

import type { FocusEventHandler, PointerEventHandler, ReactNode } from "react";
import { OPEN_RESUME_GATE_EVENT } from "@/lib/resume-auth";

interface ResumeGateButtonProps {
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
  onPointerEnter?: PointerEventHandler<HTMLButtonElement>;
  onPointerLeave?: PointerEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
}

export function ResumeGateButton({
  className,
  children,
  ariaLabel,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
}: ResumeGateButtonProps) {
  const handleClick = () => {
    window.dispatchEvent(new Event(OPEN_RESUME_GATE_EVENT));
  };

  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      onClick={handleClick}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {children}
    </button>
  );
}
