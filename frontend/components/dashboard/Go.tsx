import Link from "next/link";
import type { ReactNode } from "react";

/** Opens an exercise. For a locked one it is a button that shows the Premium pop-up instead. */
export function Go({ href, locked, onLocked, className, label, children }: {
  href: string; locked: boolean; onLocked: () => void; className?: string; label?: string; children: ReactNode;
}) {
  return locked
    ? <button type="button" onClick={onLocked} aria-label={label && `${label}, Premium`} className={className}>{children}</button>
    : <Link href={href} aria-label={label} className={className}>{children}</Link>;
}
