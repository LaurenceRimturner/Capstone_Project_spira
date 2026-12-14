import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { FadeUpDownProps } from "./types";

export default function FadeUpDown({ className, children }: FadeUpDownProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      gsap.from(ref.current, { opacity: 0, y: 13, duration: 0.3 });
      gsap.to(ref.current, { opacity: 0, y: 13, duration: 0.4, delay: 2.6 });
    });
    return () => context.revert();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
