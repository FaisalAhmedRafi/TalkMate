import Image from "next/image";

/** The TM logo. Give it a height with `className`; it is wider than tall, so the width follows. The name always stands beside it or in the link's label. */
export function LogoMark({ className }: { className: string }) {
  return <Image src="/logo/talkmate.png" alt="" width={800} height={461} sizes="80px" loading="eager" className={`w-auto shrink-0 ${className}`} />;
}
