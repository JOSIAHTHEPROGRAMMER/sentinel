"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";

export default function DashboardError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<Panel flush>
			<EmptyState
				icon={TriangleAlert}
				title="Something went wrong"
				description={`This page could not be loaded. Your data is safe. Try again, and if it keeps happening, go back to the overview.${error.digest ? ` Reference: ${error.digest}` : ""}`}
				action={
					<div className="flex gap-2">
						<Button variant="primary" onClick={reset}>
							Try again
						</Button>
						<Link
							href="/dashboard"
							className={buttonStyles({ variant: "secondary" })}
						>
							Go to overview
						</Link>
					</div>
				}
			/>
		</Panel>
	);
}
