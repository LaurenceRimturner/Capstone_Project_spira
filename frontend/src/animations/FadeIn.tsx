import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { FadeInProps } from "./types";

export default function FadeIn({ selector, className, children }: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      gsap.from(ref.current!.querySelectorAll(selector), {
        opacity: 0,
        y: 13,
        duration: 0.5,
        stagger: 0.08,
      });
    });
    return () => context.revert();
  }, [selector]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
