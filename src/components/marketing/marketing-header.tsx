"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/cn";

const links = [
	{ label: "Docs", href: "/docs" },
	{ label: "About", href: "/about" },
	{ label: "Careers", href: "/careers" },
	{ label: "Contact", href: "/contact" },
];

export function MarketingHeader({ signedIn }: { signedIn: boolean }) {
	const pathname = usePathname();
	// Open only on the page it was opened from, so navigating closes it
	const [openedAt, setOpenedAt] = useState<string | null>(null);
	const menuOpen = openedAt === pathname;

	const actions = signedIn ? (
		<Link href="/dashboard" className={buttonStyles({ variant: "primary" })}>
			Dashboard
		</Link>
	) : (
		<>
			<Link href="/sign-in" className={buttonStyles({ variant: "quiet" })}>
				Sign in
			</Link>
			<Link href="/sign-up" className={buttonStyles({ variant: "primary" })}>
				Create account
			</Link>
		</>
	);

	return (
		<header className="sticky top-0 z-20 border-b border-border bg-bg/90 backdrop-blur">
			<div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
				<div className="flex items-center gap-8">
					<Logo />
					<nav aria-label="Main navigation" className="hidden md:block">
						<ul className="flex items-center gap-1">
							{links.map((link) => {
								const active =
									pathname === link.href ||
									pathname.startsWith(`${link.href}/`);

								return (
									<li key={link.href}>
										<Link
											href={link.href}
											aria-current={active ? "page" : undefined}
											className={cn(
												"flex h-8 items-center rounded-control px-3 text-sm font-medium transition-colors",
												active ? "text-fg" : "text-fg-muted hover:text-fg",
											)}
										>
											{link.label}
										</Link>
									</li>
								);
							})}
						</ul>
					</nav>
				</div>

				<div className="hidden items-center gap-2 md:flex">{actions}</div>

				<Button
					variant="quiet"
					size="sm"
					className="w-8 px-0 md:hidden"
					aria-label={menuOpen ? "Close menu" : "Open menu"}
					aria-expanded={menuOpen}
					aria-controls="marketing-menu"
					onClick={() => setOpenedAt(menuOpen ? null : pathname)}
				>
					{menuOpen ? (
						<X aria-hidden="true" className="size-4" />
					) : (
						<Menu aria-hidden="true" className="size-4" />
					)}
				</Button>
			</div>

			{menuOpen && (
				<div
					id="marketing-menu"
					className="border-t border-border bg-bg px-4 py-3 md:hidden"
				>
					<ul className="space-y-0.5">
						{links.map((link) => (
							<li key={link.href}>
								<Link
									href={link.href}
									className="flex h-9 items-center rounded-control px-2 text-sm font-medium text-fg-muted transition-colors hover:bg-raised hover:text-fg"
								>
									{link.label}
								</Link>
							</li>
						))}
					</ul>
					<div className="mt-3 flex gap-2 border-t border-border pt-3">
						{actions}
					</div>
				</div>
			)}
		</header>
	);
}
