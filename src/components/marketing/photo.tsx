import Image from "next/image";
import { cn } from "@/lib/cn";

type PhotoProps = {
	src: string;
	className?: string;
	// Photos are atmosphere, so they are decorative unless a caption is needed
	alt?: string;
	sizes?: string;
};

export function Photo({
	src,
	className,
	alt = "",
	sizes = "(min-width: 1152px) 560px, 100vw",
}: PhotoProps) {
	return (
		<div
			className={cn(
				"relative aspect-3/2 overflow-hidden rounded-panel border border-border bg-raised",
				className,
			)}
		>
			<Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
		</div>
	);
}
