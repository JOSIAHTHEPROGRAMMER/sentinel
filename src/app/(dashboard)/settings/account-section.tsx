"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { LocalDate } from "@/components/ui/local-date";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { Panel } from "@/components/ui/panel";
import { authClient } from "@/lib/auth/client";

type AccountSectionProps = {
	email: string;
	pendingPurgeAfter: string | null;
};

export function AccountSection({
	email,
	pendingPurgeAfter,
}: AccountSectionProps) {
	const [open, setOpen] = useState(false);
	const [password, setPassword] = useState("");
	const [confirmEmail, setConfirmEmail] = useState("");
	const [requesting, setRequesting] = useState(false);
	const [error, setError] = useState("");

	const ready =
		password.length > 0 &&
		confirmEmail.trim().toLowerCase() === email.trim().toLowerCase();

	function closeDialog() {
		setOpen(false);
		setPassword("");
		setConfirmEmail("");
		setError("");
	}

	async function requestDeletion() {
		setError("");
		setRequesting(true);

		try {
			const response = await fetch("/api/account/deletion", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ password, email: confirmEmail }),
			});

			const data: { error?: string } = await response.json();

			if (!response.ok) {
				throw new Error(data.error ?? "Unable to schedule the deletion.");
			}

			// The server already revoked every session; this clears the local cookie too
			try {
				await authClient.signOut();
			} catch {
				// Nothing to clean up if the session is already gone
			}

			window.location.assign("/sign-in?account=deletion-scheduled");
		} catch (cause) {
			setError(
				cause instanceof Error
					? cause.message
					: "Something went wrong. Please try again.",
			);
			setRequesting(false);
		}
	}

	function submitOnEnter(event: React.KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Enter") {
			event.preventDefault();

			if (ready && !requesting) {
				void requestDeletion();
			}
		}
	}

	return (
		<div className="max-w-2xl">
			<Panel
				title="Delete account"
				description="Permanently removes your monitors, projects, check history, incidents and settings. You'll have a grace period to change your mind before anything is removed."
			>
				{pendingPurgeAfter ? (
					<Notice tone="warning">
						Your account is scheduled for deletion on{" "}
						<LocalDate value={pendingPurgeAfter} />. Use the Cancel deletion
						button at the top of the page to keep it.
					</Notice>
				) : (
					<Button variant="danger" onClick={() => setOpen(true)}>
						<Trash2 aria-hidden="true" className="size-4" />
						Delete account
					</Button>
				)}
			</Panel>

			<Modal
				open={open}
				onClose={closeDialog}
				title="Delete your account?"
				description="Nothing is removed until the grace period ends, and you can cancel by signing in again. All your sessions end now."
				dismissible={!requesting}
				footer={
					<>
						<Button
							variant="secondary"
							onClick={closeDialog}
							disabled={requesting}
						>
							Cancel
						</Button>
						<Button
							variant="danger"
							onClick={() => void requestDeletion()}
							loading={requesting}
							disabled={!ready}
						>
							Delete my account
						</Button>
					</>
				}
			>
				<div className="space-y-4">
					<Field label="Your password">
						{(control) => (
							<Input
								{...control}
								type="password"
								required
								autoComplete="current-password"
								value={password}
								onChange={(event) => setPassword(event.target.value)}
								onKeyDown={submitOnEnter}
							/>
						)}
					</Field>

					<Field label="Type your email address to confirm">
						{(control) => (
							<Input
								{...control}
								type="email"
								required
								autoComplete="off"
								placeholder={email}
								value={confirmEmail}
								onChange={(event) => setConfirmEmail(event.target.value)}
								onKeyDown={submitOnEnter}
							/>
						)}
					</Field>

					{error && <Notice tone="danger">{error}</Notice>}
				</div>
			</Modal>
		</div>
	);
}
