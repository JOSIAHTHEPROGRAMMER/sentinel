"use client";

import "./globals.css";

export default function GlobalError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<html lang="en">
			<body className="flex min-h-screen items-center justify-center bg-bg p-6 text-fg">
				<div className="max-w-sm text-center">
					<h1 className="text-xl font-semibold">Something went wrong</h1>
					<p className="mt-2 text-sm text-fg-muted">
						Sentinel hit an unexpected error. Your data is safe.
						{error.digest ? ` Reference: ${error.digest}` : ""}
					</p>
					<button
						type="button"
						onClick={reset}
						className="mt-4 h-9 cursor-pointer rounded-control bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent-hover"
					>
						Try again
					</button>
				</div>
			</body>
		</html>
	);
}
