"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function Modal({ children, onClose, label, wide }: {
  children: React.ReactNode; onClose: () => void; label: string; wide?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  // the keyboard moves into the pop-up, stays there while it is open and goes back to where it was
  useEffect(() => {
    const el = box.current, before = document.activeElement as HTMLElement | null;
    if (!el) return;
    if (!el.contains(before)) el.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const all = [...el.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, summary")].filter((x) => x.offsetParent && !x.matches(":disabled"));
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement !== edge && !(e.shiftKey && document.activeElement === el)) return;
      e.preventDefault();
      (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
    };
    el.addEventListener("keydown", trap);
    return () => { el.removeEventListener("keydown", trap); if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-canvas/75 p-4" onClick={onClose}>
      <div
        ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}
        className={`grow-in relative outline-none max-h-[90vh] w-full overflow-y-auto rounded-3xl rounded-bl-[0.3rem] border border-line/10 bg-surface p-6 shadow-2xl [--grow-from:50%_100%] ${wide ? "max-w-xl" : "max-w-md"}`}
      >
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-ink"><X size={18} /></button>
        {children}
      </div>
    </div>
  );
}

export const Select = ({ value, onChange, options, label }: {
  value: string; onChange: (v: string) => void; options: string[]; label: string;
}) => (
  <select
    aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
    className="rounded-lg border border-line/10 bg-canvas px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-brand-500"
  >
    {options.map((o) => <option key={o}>{o}</option>)}
  </select>
);

export const ErrorText = ({ text }: { text: string | null }) =>
  text ? <p role="alert" className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{text}</p> : null;
