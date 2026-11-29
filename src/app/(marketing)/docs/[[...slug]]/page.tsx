import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findDocPage, getNeighbours } from "@/features/docs/registry";

type PageProps = {
	params: Promise<{ slug?: string[] }>;
};

function toPath(slug: string[] | undefined): string {
	return slug && slug.length > 0 ? `/docs/${slug.join("/")}` : "/docs";
}

export async function generateMetadata({
	params,
}: PageProps): Promise<Metadata> {
	const { slug } = await params;
	const page = findDocPage(toPath(slug));

	return page
		? { title: `${page.title} | Documentation`, description: page.description }
		: {};
}

export default async function DocsPage({ params }: PageProps) {
	const { slug } = await params;
	const path = toPath(slug);
	const page = findDocPage(path);

	if (!page) {
		notFound();
	}

	const { previous, next } = getNeighbours(path);

	return (
		<div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_12rem]">
			<article className="min-w-0 max-w-2xl">
				<p className="text-ui text-fg-subtle">{page.group}</p>
				<h1 className="mt-1 text-2xl font-semibold tracking-tight">
					{page.title}
				</h1>
				<p className="mt-2 text-fg-muted">{page.description}</p>

				<div className="mt-8 space-y-10">
					{page.sections.map((section) => (
						<section key={section.id} id={section.id} className="scroll-mt-20">
							<h2 className="text-lg font-semibold">{section.title}</h2>
							<div className="mt-3 space-y-3">{section.body}</div>
						</section>
					))}
				</div>

				<nav
					aria-label="Previous and next page"
					className="mt-14 flex flex-wrap justify-between gap-3 border-t border-border pt-6"
				>
					{previous ? (
						<Link
							href={previous.path}
							className="flex items-center gap-1.5 text-sm text-fg-muted transition-colors hover:text-fg"
						>
							<ChevronLeft aria-hidden="true" className="size-4" />
							{previous.title}
						</Link>
					) : (
						<span />
					)}
					{next && (
						<Link
							href={next.path}
							className="flex items-center gap-1.5 text-sm text-fg-muted transition-colors hover:text-fg"
						>
							{next.title}
							<ChevronRight aria-hidden="true" className="size-4" />
						</Link>
					)}
				</nav>
			</article>

			<nav aria-label="On this page" className="hidden xl:block">
				<div className="sticky top-20">
					<p className="text-xs font-medium text-fg-subtle">On this page</p>
					<ul className="mt-3 space-y-2 border-l border-border pl-3">
						{page.sections.map((section) => (
							<li key={section.id}>
								<a
									href={`#${section.id}`}
									className="text-ui text-fg-muted transition-colors hover:text-fg"
								>
									{section.title}
								</a>
							</li>
						))}
					</ul>
				</div>
			</nav>
		</div>
	);
}
