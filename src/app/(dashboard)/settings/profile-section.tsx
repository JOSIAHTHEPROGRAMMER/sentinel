"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { LocalDate } from "@/components/ui/local-date";
import { Notice } from "@/components/ui/notice";
import { Panel } from "@/components/ui/panel";
import { authClient } from "@/lib/auth/client";

type ProfileSectionProps = {
	name: string;
	email: string;
	createdAt: string;
};

export function ProfileSection({
	name: initialName,
	email,
	createdAt,
}: ProfileSectionProps) {
	const router = useRouter();
	const [name, setName] = useState(initialName);
	const [savedName, setSavedName] = useState(initialName);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setNotice("");

		const trimmed = name.trim();

		if (trimmed.length < 1 || trimmed.length > 100) {
			setError("Name must be between 1 and 100 characters.");
			return;
		}

		setSaving(true);

		try {
			const result = await authClient.updateUser({ name: trimmed });

			if (result.error) {
				setError(result.error.message ?? "Unable to update your name.");
				return;
			}

			setName(trimmed);
			setSavedName(trimmed);
			setNotice("Your name has been updated.");
			router.refresh();
		} catch {
			setError("Something went wrong. Please try again.");
		} finally {
			setSaving(false);
		}
	}

	return (
		<form onSubmit={handleSubmit} className="max-w-2xl">
			<Panel title="Profile">
				<p className="mb-4 text-sm text-fg-muted">
					Member since <LocalDate value={createdAt} />
				</p>

				<div className="space-y-4">
					<Field label="Name">
						{(control) => (
							<Input
								{...control}
								type="text"
								required
								maxLength={100}
								autoComplete="name"
								value={name}
								onChange={(event) => setName(event.target.value)}
							/>
						)}
					</Field>

					<Field label="Email" hint="Your email address can't be changed here.">
						{(control) => (
							<Input
								{...control}
								type="email"
								value={email}
								readOnly
								className="cursor-not-allowed opacity-60"
							/>
						)}
					</Field>
				</div>

				{error && (
					<Notice tone="danger" className="mt-4">
						{error}
					</Notice>
				)}
				{notice && (
					<Notice tone="success" className="mt-4">
						{notice}
					</Notice>
				)}

				<div className="mt-4 flex justify-end">
					<Button
						type="submit"
						variant="primary"
						loading={saving}
						disabled={!name.trim() || name.trim() === savedName}
					>
						Save name
					</Button>
				</div>
			</Panel>
		</form>
	);
}
