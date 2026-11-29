import Image from "next/image";
import { cn } from "@/lib/cn";

type PhotoProps = {
	src: string;
	className?: string;
	// Photos are atmosphere, so they are decorative unless a caption is needed
	alt?: string;
	// Text shown over the bottom of the photo
	caption?: string;
	sizes?: string;
};

export function Photo({
	src,
	className,
	alt = "",
	caption,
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
			{caption && (
				<>
					<div
						aria-hidden="true"
						className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent"
					/>
					<p className="absolute inset-x-0 bottom-0 p-5 text-base font-semibold text-white">
						{caption}
					</p>
				</>
			)}
		</div>
	);
}
