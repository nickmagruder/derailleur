"use client";

// Adapted from shadcn/ui (MIT, Copyright (c) 2023 shadcn, https://github.com/shadcn-ui/ui).

import { Label as LabelPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn("text-xs font-medium text-foreground", className)}
      {...props}
    />
  );
}

export { Label };
