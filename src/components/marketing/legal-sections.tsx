import type { ReactNode } from "react";

export type LegalSection = {
	title: string;
	body: ReactNode;
};

type LegalSectionsProps = {
	sections: LegalSection[];
	headingAs?: "h2" | "h3" | "h4";
	className?: string;
};

export function LegalSections({
	sections,
	headingAs: Heading = "h2",
	className = "space-y-10",
}: LegalSectionsProps) {
	return (
		<div className={className}>
			{sections.map((section, index) => (
				<section key={section.title}>
					<Heading className="text-base font-semibold text-fg">
						{index + 1}. {section.title}
					</Heading>
					<div className="mt-3 space-y-3 text-sm text-fg-muted">
						{section.body}
					</div>
				</section>
			))}
		</div>
	);
}
