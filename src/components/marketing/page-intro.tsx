import type { ReactNode } from "react";

type PageIntroProps = {
	title: string;
	description: string;
	children?: ReactNode;
};

export function PageIntro({ title, description, children }: PageIntroProps) {
	return (
		<section className="border-b border-border">
			<div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
				<h1 className="max-w-2xl text-3xl font-semibold tracking-tight">
					{title}
				</h1>
				<p className="mt-4 max-w-2xl text-base text-fg-muted">{description}</p>
				{children}
			</div>
		</section>
	);
}
