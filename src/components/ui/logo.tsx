import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ size = 28 }: { size?: number }) {
	// Decorative: the name next to it carries the meaning
	return (
		<Image
			src="/logo-mark.png"
			alt=""
			width={size}
			height={size}
			className="shrink-0"
		/>
	);
}

type LogoProps = {
	href?: string;
	className?: string;
	// The name text color, for use over photos
	nameClassName?: string;
};

export function Logo({
	href = "/",
	className,
	nameClassName = "text-fg",
}: LogoProps) {
	return (
		<Link
			href={href}
			className={cn(
				"flex w-fit items-center gap-2.5 rounded-control transition-opacity hover:opacity-80",
				className,
			)}
		>
			<LogoMark />
			<span className={cn("text-sm font-semibold", nameClassName)}>
				Sentinel
			</span>
		</Link>
	);
}
