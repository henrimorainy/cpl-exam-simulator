import type { ReactNode } from "react";

type SectionHeadProps = {
  eyebrow: string;
  title: ReactNode;
  sub?: string;
  right?: ReactNode;
};

export default function SectionHead({ eyebrow, title, sub, right }: SectionHeadProps) {
  return (
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div className="max-w-[620px]">
        <p className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-accent">
          <span className="h-px w-5 bg-accent/60" />
          {eyebrow}
        </p>
        <h2 className="mt-3 font-display text-[30px] font-extrabold leading-[1.02] tracking-[-0.042em] sm:text-[38px]">
          {title}
        </h2>
        {sub && <p className="mt-3 text-[14px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
