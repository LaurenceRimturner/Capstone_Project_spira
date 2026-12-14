import type { ReactNode } from "react";

export type FadeInProps = {
  selector: string;
  className?: string;
  children: ReactNode;
};

export type FadeSlideProps = {
  show: boolean;
  className?: string;
  children: ReactNode;
};

export type FadeUpDownProps = {
  className?: string;
  children: ReactNode;
};
