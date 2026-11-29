"use client";

import { useSearchParams } from "next/navigation";
import { Notice } from "@/components/ui/notice";

export function DeletionScheduledNotice() {
	const searchParams = useSearchParams();

	if (searchParams.get("account") !== "deletion-scheduled") {
		return null;
	}

	return (
		<Notice tone="warning" className="mb-4">
			Your account is scheduled for deletion. To keep it, sign in again before
			the deadline and choose Cancel deletion.
		</Notice>
	);
}
