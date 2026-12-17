import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
	"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
	{
		variants: {
			variant: {
				default: "border-transparent bg-primary/15 text-primary",
				secondary: "border-white/10 bg-white/5 text-foreground",
				outline: "border-white/15 text-foreground",
				success: "border-transparent bg-success/15 text-[hsl(142_71%_70%)]",
				warning: "border-transparent bg-warning/15 text-[hsl(38_92%_70%)]",
				destructive:
					"border-transparent bg-destructive/15 text-[hsl(0_84%_75%)]",
			},
		},
		defaultVariants: { variant: "default" },
	},
);

export interface BadgeProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
	return (
		<div className={cn(badgeVariants({ variant }), className)} {...props} />
	);
}

export { Badge, badgeVariants };
