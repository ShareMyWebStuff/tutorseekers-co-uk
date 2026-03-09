import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary-hover",
        success: "border-transparent bg-success text-success-foreground hover:bg-success-hover",
        destructive: "border-transparent bg-error text-error-foreground hover:bg-error-hover",
        secondary: "border-transparent bg-muted text-muted-foreground",
        warning: "border-[#e6b25c] bg-[#fff6e2] text-[#ad6704] hover:bg-[#ffefc7]"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"div"> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
