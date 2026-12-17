import { cn } from "@/lib/utils";

export function UsdcBadge({
	size = 20,
	withLabel = true,
	className,
}: {
	size?: number;
	withLabel?: boolean;
	className?: string;
}) {
	return (
		<span className={cn("inline-flex items-center gap-1.5", className)}>
			<span
				className="relative inline-flex items-center justify-center rounded-full"
				style={{
					width: size,
					height: size,
					background: "#2775CA",
					color: "white",
					fontSize: Math.max(10, Math.floor(size * 0.55)),
				}}
				aria-hidden
			>
				<strong style={{ fontWeight: 700, letterSpacing: -0.5 }}>$</strong>
			</span>
			{withLabel ? (
				<span className="font-medium text-foreground">USDC</span>
			) : null}
		</span>
	);
}
