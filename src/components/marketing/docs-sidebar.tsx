"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { DocNavGroup } from "@/features/docs/types";
import { cn } from "@/lib/cn";

export function DocsSidebar({ groups }: { groups: DocNavGroup[] }) {
	const pathname = usePathname();

	const nav = (
		<nav aria-label="Documentation" className="space-y-6">
			{groups.map((group) => (
				<div key={group.title}>
					<p className="px-2 pb-1.5 text-xs font-medium text-fg-subtle">
						{group.title}
					</p>
					<ul className="space-y-0.5">
						{group.items.map((item) => {
							const active = pathname === item.path;

							return (
								<li key={item.path}>
									<Link
										href={item.path}
										aria-current={active ? "page" : undefined}
										className={cn(
											"flex h-8 items-center rounded-control px-2 text-sm transition-colors",
											active
												? "bg-accent-subtle font-medium text-fg"
												: "text-fg-muted hover:bg-raised hover:text-fg",
										)}
									>
										{item.title}
									</Link>
								</li>
							);
						})}
					</ul>
				</div>
			))}
		</nav>
	);

	return (
		<>
			{/* Keyed on the path, so navigating closes it */}
			<details
				key={pathname}
				className="group rounded-panel border border-border bg-surface md:hidden"
			>
				<summary className="flex h-10 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium">
					Documentation menu
					<ChevronDown
						aria-hidden="true"
						className="size-4 transition-transform group-open:rotate-180"
					/>
				</summary>
				<div className="border-t border-border p-3">{nav}</div>
			</details>

			<aside className="hidden self-start md:sticky md:top-20 md:block">
				{nav}
			</aside>
		</>
	);
}
