"use client";

import { trackConversion } from "@/lib/gtag";

export function PhoneLink({
  tel,
  children,
  className,
}: {
  tel: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={`tel:${tel}`}
      onClick={() => trackConversion()}
      className={className}
    >
      {children}
    </a>
  );
}
