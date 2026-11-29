import { DocsSidebar } from "@/components/marketing/docs-sidebar";
import { docNav } from "@/features/docs/registry";

export default function DocsLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[14rem_1fr] md:gap-12">
			<DocsSidebar groups={docNav} />
			<div className="min-w-0">{children}</div>
		</div>
	);
}
