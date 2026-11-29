import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { DeletionScheduledNotice } from "@/components/auth/deletion-scheduled-notice";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
	return (
		<AuthLayout
			title="Welcome back"
			description="Sign in to manage your API monitors."
			footer={
				<>
					Don't have an account?{" "}
					<Link
						href="/sign-up"
						className="font-medium text-accent-text transition-colors hover:text-accent-text-hover"
					>
						Create one
					</Link>
				</>
			}
		>
			<Suspense>
				<DeletionScheduledNotice />
			</Suspense>
			<SignInForm />
		</AuthLayout>
	);
}
