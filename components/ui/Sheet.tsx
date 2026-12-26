"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

interface Props {
  /** Accessible name of the dialog. */
  label: string;
  onClose: () => void;
  /** Layout of the full-screen container. */
  className?: string;
  style?: React.CSSProperties;
  panelClassName: string;
  children: ReactNode;
}

/**
 * Modal panel: a bottom sheet on phones, centred from `sm`. Native <dialog>
 * traps the focus, hides the page from assistive tech, closes on Escape and
 * gives the focus back to whatever opened it.
 */
export default function Sheet({
  label,
  onClose,
  className = "items-end sm:items-center",
  style,
  panelClassName,
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // Layout effect: its cleanup runs while the dialog is still in the page,
  // which close() needs in order to restore the focus.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        // Escape: let the parent unmount it, so there is one way to close.
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 m-0 p-0 w-full h-full max-w-none max-h-none border-0 flex justify-center bg-black/50 backdrop-blur-sm backdrop:bg-transparent text-text-primary ${className}`}
      style={style}
    >
      <div
        className={`wx-sheet relative bg-layer-1 w-full flex flex-col shadow-2xl ${panelClassName}`}
      >
        {children}
      </div>
    </dialog>
  );
}
