"use client";

import { useEffect, useRef, useState } from "react";
import {
	LEGAL_UPDATED,
	privacySections,
	termsSections,
} from "@/components/marketing/legal-content";
import { LegalSections } from "@/components/marketing/legal-sections";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

// A few pixels of tolerance for fractional scroll positions
function atEnd(element: HTMLElement): boolean {
	return (
		element.clientHeight > 0 &&
		element.scrollTop + element.clientHeight >= element.scrollHeight - 8
	);
}

type ConsentBodyProps = {
	onAccept: () => void;
	onCancel: () => void;
};

// Mounted only while the dialog is open, so the scroll requirement starts
// again every time it is opened
function ConsentBody({ onAccept, onCancel }: ConsentBodyProps) {
	const scrollRef = useRef<HTMLElement>(null);
	const [reachedEnd, setReachedEnd] = useState(false);

	// The dialog is still hidden when this first mounts, so the size is
	// observed instead of read once. A document short enough to need no
	// scrolling counts as read as soon as it is shown.
	useEffect(() => {
		const element = scrollRef.current;

		if (!element) {
			return;
		}

		const observer = new ResizeObserver(() => {
			if (atEnd(element)) {
				setReachedEnd(true);
			}
		});

		observer.observe(element);

		return () => observer.disconnect();
	}, []);

	return (
		<>
			<section
				ref={scrollRef}
				aria-label="Terms of Service and Privacy Policy"
				// Focusable so keyboard users can scroll it
				// biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be focusable for keyboard scrolling
				tabIndex={0}
				onScroll={(event) => {
					if (atEnd(event.currentTarget)) {
						setReachedEnd(true);
					}
				}}
				className="max-h-[50vh] space-y-8 overflow-y-auto rounded-control border border-border bg-surface p-4"
			>
				<section>
					<h3 className="text-base font-semibold text-fg">Terms of Service</h3>
					<p className="mt-1 text-ui text-fg-subtle">
						Last updated {LEGAL_UPDATED}
					</p>
					<LegalSections
						sections={termsSections}
						headingAs="h4"
						className="mt-4 space-y-6"
					/>
				</section>

				<section>
					<h3 className="text-base font-semibold text-fg">Privacy Policy</h3>
					<p className="mt-1 text-ui text-fg-subtle">
						Last updated {LEGAL_UPDATED}
					</p>
					<LegalSections
						sections={privacySections}
						headingAs="h4"
						className="mt-4 space-y-6"
					/>
				</section>
			</section>

			<div className="mt-4 flex flex-wrap items-center justify-between gap-3">
				<p className="text-ui text-fg-subtle" aria-live="polite">
					{reachedEnd
						? "You have reached the end."
						: "Scroll to the end to continue."}
				</p>
				<div className="flex gap-2">
					<Button variant="secondary" onClick={onCancel}>
						Cancel
					</Button>
					<Button variant="primary" onClick={onAccept} disabled={!reachedEnd}>
						I agree
					</Button>
				</div>
			</div>
		</>
	);
}

type TermsConsentDialogProps = {
	open: boolean;
	onAccept: () => void;
	onClose: () => void;
};

export function TermsConsentDialog({
	open,
	onAccept,
	onClose,
}: TermsConsentDialogProps) {
	return (
		<Modal
			open={open}
			onClose={onClose}
			size="lg"
			title="Terms of Service and Privacy Policy"
			description="Read both documents to the end to accept them."
		>
			<ConsentBody onAccept={onAccept} onCancel={onClose} />
		</Modal>
	);
}
