"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Panel } from "@/components/ui/panel";
import {
	MAX_INTERVAL_SECONDS,
	MAX_TIMEOUT_MS,
	MIN_INTERVAL_SECONDS,
	MIN_TIMEOUT_MS,
	type UserSettings,
	validateUserSettings,
} from "@/lib/validation/user-settings";

export function DefaultsSection({ settings }: { settings: UserSettings }) {
	const [savedSettings, setSavedSettings] = useState(settings);
	const [intervalSeconds, setIntervalSeconds] = useState(
		String(settings.defaultIntervalSeconds),
	);
	const [timeoutMs, setTimeoutMs] = useState(String(settings.defaultTimeoutMs));
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	const unchanged =
		Number(intervalSeconds) === savedSettings.defaultIntervalSeconds &&
		Number(timeoutMs) === savedSettings.defaultTimeoutMs;

	async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setNotice("");

		const validation = validateUserSettings({
			defaultIntervalSeconds: Number(intervalSeconds),
			defaultTimeoutMs: Number(timeoutMs),
		});

		if (!validation.valid) {
			setError(validation.error);
			return;
		}

		setSaving(true);

		try {
			const response = await fetch("/api/settings", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(validation.settings),
			});

			const data: { settings?: UserSettings; error?: string } =
				await response.json();

			if (!response.ok || !data.settings) {
				throw new Error(data.error ?? "Unable to save your defaults.");
			}

			setSavedSettings(data.settings);
			setIntervalSeconds(String(data.settings.defaultIntervalSeconds));
			setTimeoutMs(String(data.settings.defaultTimeoutMs));
			setNotice("Your monitoring defaults have been saved.");
		} catch (cause) {
			setError(
				cause instanceof Error
					? cause.message
					: "Something went wrong. Please try again.",
			);
		} finally {
			setSaving(false);
		}
	}

	return (
		<form onSubmit={handleSubmit} className="max-w-2xl">
			<Panel
				title="Monitoring defaults"
				description="New monitors start with these values. Existing monitors keep their own settings."
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<Field
						label="Check interval (seconds)"
						hint={`${MIN_INTERVAL_SECONDS} to ${MAX_INTERVAL_SECONDS} seconds`}
					>
						{(control) => (
							<Input
								{...control}
								type="number"
								required
								min={MIN_INTERVAL_SECONDS}
								max={MAX_INTERVAL_SECONDS}
								step={1}
								value={intervalSeconds}
								onChange={(event) => setIntervalSeconds(event.target.value)}
							/>
						)}
					</Field>

					<Field
						label="Request timeout (milliseconds)"
						hint={`${MIN_TIMEOUT_MS} to ${MAX_TIMEOUT_MS} milliseconds`}
					>
						{(control) => (
							<Input
								{...control}
								type="number"
								required
								min={MIN_TIMEOUT_MS}
								max={MAX_TIMEOUT_MS}
								step={1}
								value={timeoutMs}
								onChange={(event) => setTimeoutMs(event.target.value)}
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
						disabled={unchanged}
					>
						Save defaults
					</Button>
				</div>
			</Panel>
		</form>
	);
}
