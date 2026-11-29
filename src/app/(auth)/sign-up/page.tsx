import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
	return (
		<AuthLayout
			title="Create your account"
			description="Get started monitoring your API endpoints."
			footer={
				<>
					Already have an account?{" "}
					<Link
						href="/sign-in"
						className="font-medium text-accent-text transition-colors hover:text-accent-text-hover"
					>
						Sign in
					</Link>
				</>
			}
		>
			<SignUpForm />
		</AuthLayout>
	);
}
