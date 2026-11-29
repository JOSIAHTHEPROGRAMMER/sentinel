import type { ReactNode } from "react";
import { PageIntro } from "./page-intro";

export type LegalSection = {
	title: string;
	body: ReactNode;
};

type LegalPageProps = {
	title: string;
	description: string;
	updated: string;
	sections: LegalSection[];
};

export function LegalPage({
	title,
	description,
	updated,
	sections,
}: LegalPageProps) {
	return (
		<>
			<PageIntro title={title} description={description} />
			<div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
				<div className="max-w-2xl space-y-10">
					<p className="text-ui text-fg-subtle">Last updated {updated}</p>
					{sections.map((section, index) => (
						<section key={section.title}>
							<h2 className="text-base font-semibold">
								{index + 1}. {section.title}
							</h2>
							<div className="mt-3 space-y-3 text-sm text-fg-muted">
								{section.body}
							</div>
						</section>
					))}
				</div>
			</div>
		</>
	);
}
