"use client"

import { forwardRef, type ButtonHTMLAttributes } from "react"
import { Slot } from "@radix-ui/react-slot"
import { cn } from "@/lib/utils/cn"

const buttonVariants = {
  variant: {
    default: "bg-primary text-white hover:bg-primary-hover",
    secondary: "bg-surface text-text hover:bg-surface-hover border border-border",
    ghost: "text-text-muted hover:text-text hover:bg-surface-hover",
    destructive: "bg-error text-white hover:bg-red-600",
    outline: "border border-border text-text hover:bg-surface-hover",
    link: "text-primary underline-offset-4 hover:underline",
  },
  size: {
    sm: "h-8 px-3 text-xs rounded-md gap-1.5",
    md: "h-9 px-4 text-sm rounded-lg gap-2",
    lg: "h-10 px-5 text-sm rounded-lg gap-2",
    icon: "h-9 w-9 rounded-lg",
    "icon-sm": "h-8 w-8 rounded-md",
  },
} as const

type Variant = keyof typeof buttonVariants.variant
type Size = keyof typeof buttonVariants.size

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant
  readonly size?: Size
  readonly asChild?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50",
          buttonVariants.variant[variant],
          buttonVariants.size[size],
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, type ButtonProps }
