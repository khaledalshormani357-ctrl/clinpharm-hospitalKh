import * as React from "react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface ClinicalPanelProps extends Omit<React.ComponentPropsWithoutRef<"section">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  contentClassName?: string;
  surface?: "default" | "subtle";
  headingAs?: "h2" | "h3" | "h4";
}

export function ClinicalPanel({
  title,
  description,
  actions,
  contentClassName,
  surface = "default",
  headingAs = "h2",
  className,
  children,
  ...props
}: ClinicalPanelProps) {
  const headingId = useId();
  const Heading = headingAs;
  const hasHeader = Boolean(title || description || actions);

  return (
    <section
      data-slot="clinical-panel"
      data-surface={surface}
      aria-labelledby={title ? headingId : undefined}
      className={cn(
        "min-w-0 overflow-hidden rounded-[var(--clinical-radius-card,16px)] border border-clinical-border shadow-clinical",
        surface === "default" ? "bg-clinical-surface" : "bg-clinical-surface-subtle",
        className
      )}
      {...props}
    >
      {hasHeader && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-clinical-border px-6 py-4">
          <div className="min-w-0">
            {title && (
              <Heading
                id={headingId}
                className="font-[family-name:var(--clinical-font-display,serif)] text-sm font-bold leading-6 text-clinical-text sm:text-base"
              >
                {title}
              </Heading>
            )}
            {description && (
              <p className="mt-0.5 text-sm leading-6 text-clinical-muted">{description}</p>
            )}
          </div>
          {/* Redesign: actions must shrink and wrap instead of clipping at
              the panel edge on a 390px phone (the "إدخال مريض" button was
              cut off at the left edge in RTL). */}
          {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("min-w-0 p-6", contentClassName)}>{children}</div>
    </section>
  );
}
