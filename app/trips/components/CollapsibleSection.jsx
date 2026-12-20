"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

export default function CollapsibleSection({
  title,
  icon,
  defaultOpen = false,
  onExpand,
  children,
  badge,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const handleToggle = () => {
    const newState = !isOpen;
    setIsOpen(newState);
    if (newState && onExpand) onExpand();
  };

  return (
    <div className="mb-4 overflow-hidden rounded-2xl border border-border bg-card">
      <button
        onClick={handleToggle}
        className="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-muted/40"
      >
        <div className="flex items-center gap-3">
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-foreground">
              {icon}
            </div>
          )}
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-medium text-foreground">{title}</h2>
            {badge && (
              <span className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
                {badge}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-muted-foreground">
          {!isOpen && <span className="hidden text-sm sm:block">Show</span>}
          {isOpen ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
        </div>
      </button>

      {isOpen && <div className="border-t border-border p-5">{children}</div>}
    </div>
  );
}
