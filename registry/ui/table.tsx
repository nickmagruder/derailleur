// Adapted from shadcn/ui (MIT, Copyright (c) 2023 shadcn, https://github.com/shadcn-ui/ui).

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** `label` names the scrolling box, which keyboard users can focus to scroll. */
function Table({ className, label, ...props }: ComponentProps<"table"> & { label: string }) {
  return (
    <div
      data-slot="table-container"
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn("w-full border-collapse text-base", className)}
        {...props}
      />
    </div>
  );
}

function TableCaption({ className, ...props }: ComponentProps<"caption">) {
  return (
    <caption className={cn("py-2 text-left text-xs text-muted-foreground", className)} {...props} />
  );
}

function TableHeader(props: ComponentProps<"thead">) {
  return <thead {...props} />;
}

function TableBody(props: ComponentProps<"tbody">) {
  return <tbody {...props} />;
}

function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      className={cn("border-b border-border transition-colors duration-fast hover:bg-accent", className)}
      {...props}
    />
  );
}

function TableHead({
  className,
  numeric,
  scope = "col",
  ...props
}: ComponentProps<"th"> & { numeric?: boolean }) {
  return (
    <th
      scope={scope}
      className={cn(
        "px-3 py-2 text-left align-bottom text-xs font-medium text-muted-foreground",
        numeric && "text-right",
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, numeric, ...props }: ComponentProps<"td"> & { numeric?: boolean }) {
  return (
    <td
      className={cn(
        "px-3 py-2 align-top wrap-break-word",
        numeric && "text-right whitespace-nowrap tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

export { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow };
