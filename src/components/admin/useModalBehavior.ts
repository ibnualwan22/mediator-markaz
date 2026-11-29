"use client";

import { useEffect } from "react";

/**
 * Shared modal UX hook: closes on Escape key and locks body scroll while open.
 */
export function useModalBehavior(isOpen: boolean, onClose: () => void, disabled = false) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !disabled) {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose, disabled]);
}
