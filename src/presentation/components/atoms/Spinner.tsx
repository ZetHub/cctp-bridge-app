import { cn } from "@/lib/utils";

export function Spinner({
	className,
	size = 16,
}: {
	className?: string;
	size?: number;
}) {
	return (
		<span
			role="status"
			aria-label="Loading"
			className={cn("inline-block", className)}
			style={{ width: size, height: size }}
		>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				role="img"
				aria-label="Loading"
				className="h-full w-full animate-spin"
			>
				<title>Loading</title>
				<circle
					cx="12"
					cy="12"
					r="10"
					stroke="currentColor"
					strokeWidth="3"
					strokeOpacity="0.2"
				/>
				<path
					d="M22 12a10 10 0 0 0-10-10"
					stroke="currentColor"
					strokeWidth="3"
					strokeLinecap="round"
				/>
			</svg>
		</span>
	);
}
