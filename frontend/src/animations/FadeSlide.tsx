import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { FadeSlideProps } from "./types";

export default function FadeSlide({
  show,
  className,
  children,
}: FadeSlideProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(show);

  if (show && !visible) {
    setVisible(true);
  }

  useLayoutEffect(() => {
    if (!ref.current) return;
    const items = ref.current.children;
    const context = gsap.context(() => {
      if (show) {
        gsap.from(items, { opacity: 0, x: 13, duration: 0.25 });
      } else {
        gsap.to(items, {
          opacity: 0,
          x: 13,
          duration: 0.25,
          onComplete: () => setVisible(false),
        });
      }
    });
    return () => context.revert();
  }, [show]);

  if (!visible) return null;

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
