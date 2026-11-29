"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Panel } from "@/components/ui/panel";
import { authClient } from "@/lib/auth/client";
import {
	MAX_PASSWORD_LENGTH,
	MIN_PASSWORD_LENGTH,
	validateNewPassword,
} from "@/lib/validation/password";

export function SecuritySection() {
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setNotice("");

		const problem = validateNewPassword(
			currentPassword,
			newPassword,
			confirmation,
		);

		if (problem) {
			setError(problem);
			return;
		}

		setSaving(true);

		try {
			const result = await authClient.changePassword({
				currentPassword,
				newPassword,
				revokeOtherSessions: true,
			});

			if (result.error) {
				setError(result.error.message ?? "Unable to change your password.");
				return;
			}

			setCurrentPassword("");
			setNewPassword("");
			setConfirmation("");
			setNotice(
				"Your password has been changed and your other devices were signed out.",
			);
		} catch {
			setError("Something went wrong. Please try again.");
		} finally {
			setSaving(false);
		}
	}

	return (
		<form onSubmit={handleSubmit} className="max-w-2xl">
			<Panel
				title="Password"
				description="Changing your password signs you out of all other devices."
			>
				<div className="space-y-4">
					<Field label="Current password">
						{(control) => (
							<Input
								{...control}
								type="password"
								required
								autoComplete="current-password"
								value={currentPassword}
								onChange={(event) => setCurrentPassword(event.target.value)}
							/>
						)}
					</Field>

					<Field
						label="New password"
						hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
					>
						{(control) => (
							<Input
								{...control}
								type="password"
								required
								minLength={MIN_PASSWORD_LENGTH}
								maxLength={MAX_PASSWORD_LENGTH}
								autoComplete="new-password"
								value={newPassword}
								onChange={(event) => setNewPassword(event.target.value)}
							/>
						)}
					</Field>

					<Field label="Confirm new password">
						{(control) => (
							<Input
								{...control}
								type="password"
								required
								autoComplete="new-password"
								value={confirmation}
								onChange={(event) => setConfirmation(event.target.value)}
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
					<Button type="submit" variant="primary" loading={saving}>
						Change password
					</Button>
				</div>
			</Panel>
		</form>
	);
}
