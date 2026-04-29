import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border border-[#F05A28] bg-[#F05A28] text-white shadow-[0_10px_22px_rgba(240,90,40,0.18)] hover:bg-[#D94E1F] hover:text-white active:bg-[#D94E1F]",
        highlight:
          "border border-primary/10 bg-[hsl(var(--button-highlight))] text-[hsl(var(--button-highlight-foreground))] hover:bg-[hsl(var(--button-highlight-hover))] active:bg-[hsl(var(--button-highlight-active))]",
        destructive: "bg-error text-error-foreground hover:bg-error-hover active:bg-error-active",
        outline:
          "border border-[#1FA7A0] bg-white text-[#1FA7A0] hover:bg-[#E6F6F5] hover:text-[#1FA7A0]",
        secondary: "bg-muted text-muted-foreground hover:bg-muted/80",
        ghost: "hover:bg-muted",
        link: "text-[#1FA7A0] underline-offset-4 hover:underline"
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 rounded-lg px-3",
        lg: "h-12 px-8",
        icon: "h-10 w-10"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
