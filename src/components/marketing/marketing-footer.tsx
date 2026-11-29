import Link from "next/link";
import { Logo } from "@/components/ui/logo";

const columns = [
	{
		title: "Product",
		links: [
			{ label: "Documentation", href: "/docs" },
			{ label: "Sign in", href: "/sign-in" },
			{ label: "Create account", href: "/sign-up" },
		],
	},
	{
		title: "Company",
		links: [
			{ label: "About", href: "/about" },
			{ label: "Careers", href: "/careers" },
			{ label: "Contact", href: "/contact" },
		],
	},
	{
		title: "Legal",
		links: [
			{ label: "Privacy policy", href: "/privacy" },
			{ label: "Terms of service", href: "/terms" },
		],
	},
];

export function MarketingFooter() {
	return (
		<footer className="border-t border-border bg-surface">
			<div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
				<div className="space-y-3">
					<Logo />
					<p className="max-w-xs text-sm text-fg-muted">
						API and endpoint monitoring with incident tracking and response-time
						history.
					</p>
				</div>

				{columns.map((column) => (
					<nav key={column.title} aria-label={column.title}>
						<h2 className="text-xs font-medium text-fg-subtle">
							{column.title}
						</h2>
						<ul className="mt-3 space-y-2">
							{column.links.map((link) => (
								<li key={link.href}>
									<Link
										href={link.href}
										className="text-sm text-fg-muted transition-colors hover:text-fg"
									>
										{link.label}
									</Link>
								</li>
							))}
						</ul>
					</nav>
				))}
			</div>

			<div className="border-t border-border">
				<div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-ui text-fg-subtle sm:px-6">
					<p>© 2026 Sentinel. All rights reserved.</p>
					<p>Sentinel is a portfolio project.</p>
				</div>
			</div>
		</footer>
	);
}
