"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { TermsConsentDialog } from "@/components/auth/terms-consent-dialog";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth/client";

const PASSWORD_MIN = 8;

const linkButton =
	"cursor-pointer font-medium text-accent-text transition-colors hover:text-accent-text-hover";

export function SignUpForm() {
	const router = useRouter();
	const consentId = useId();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [accepted, setAccepted] = useState(false);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");

		if (name.trim().length < 1 || name.trim().length > 100) {
			setError("Name must be between 1 and 100 characters.");
			return;
		}

		if (password.length < PASSWORD_MIN) {
			setError(`Password must contain at least ${PASSWORD_MIN} characters.`);
			return;
		}

		if (!accepted) {
			setError("Read and accept the Terms of Service and Privacy Policy.");
			return;
		}

		setLoading(true);

		try {
			const result = await authClient.signUp.email({
				name: name.trim(),
				email: email.trim(),
				password,
			});

			if (result.error) {
				setError(result.error.message ?? "Unable to create your account.");
				return;
			}

			router.replace("/dashboard");
			router.refresh();
		} catch {
			setError("Something went wrong. Please try again.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<>
			<form onSubmit={handleSubmit} className="space-y-4">
				<Field label="Name">
					{(control) => (
						<Input
							{...control}
							name="name"
							autoComplete="name"
							maxLength={100}
							required
							value={name}
							onChange={(event) => setName(event.target.value)}
							placeholder="Your name"
						/>
					)}
				</Field>

				<Field label="Email">
					{(control) => (
						<Input
							{...control}
							name="email"
							type="email"
							autoComplete="email"
							required
							value={email}
							onChange={(event) => setEmail(event.target.value)}
							placeholder="you@example.com"
						/>
					)}
				</Field>

				<Field label="Password" hint={`At least ${PASSWORD_MIN} characters.`}>
					{(control) => (
						<Input
							{...control}
							name="password"
							type="password"
							autoComplete="new-password"
							minLength={PASSWORD_MIN}
							required
							value={password}
							onChange={(event) => setPassword(event.target.value)}
						/>
					)}
				</Field>

				<div className="flex items-start gap-2.5">
					<input
						type="checkbox"
						name="terms"
						checked={accepted}
						aria-labelledby={`${consentId}-label`}
						// Ticking opens the documents. The box is only ticked by accepting them.
						onChange={() =>
							accepted ? setAccepted(false) : setDialogOpen(true)
						}
						className="mt-0.5 size-4 shrink-0 cursor-pointer accent-accent"
					/>
					<p id={`${consentId}-label`} className="text-sm text-fg-muted">
						I have read and agree to the{" "}
						<button
							type="button"
							onClick={() => setDialogOpen(true)}
							className={linkButton}
						>
							Terms of Service
						</button>{" "}
						and{" "}
						<button
							type="button"
							onClick={() => setDialogOpen(true)}
							className={linkButton}
						>
							Privacy Policy
						</button>
						.
					</p>
				</div>

				{error && <Notice tone="danger">{error}</Notice>}

				<Button
					type="submit"
					variant="primary"
					loading={loading}
					disabled={!accepted}
					className="w-full"
				>
					Create account
				</Button>
			</form>

			<TermsConsentDialog
				open={dialogOpen}
				onClose={() => setDialogOpen(false)}
				onAccept={() => {
					setAccepted(true);
					setDialogOpen(false);
				}}
			/>
		</>
	);
}
