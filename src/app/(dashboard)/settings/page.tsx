import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/auth/session";
import { getPendingDeletion } from "@/lib/data/account-deletion";
import { getUserSettings } from "@/lib/data/user-settings";
import SettingsClient from "./settings-client";

type SettingsContentProps = {
	userId: string;
	name: string;
	email: string;
	createdAt: string;
};

async function SettingsContent({
	userId,
	name,
	email,
	createdAt,
}: SettingsContentProps) {
	const [settings, pending] = await Promise.all([
		getUserSettings(userId),
		getPendingDeletion(userId),
	]);

	return (
		<SettingsClient
			name={name}
			email={email}
			createdAt={createdAt}
			settings={settings}
			pendingPurgeAfter={pending?.purgeAfter ?? null}
		/>
	);
}

function SettingsSkeleton() {
	return (
		<div aria-busy="true" className="space-y-6">
			<Skeleton className="h-7 w-32" />
			<Skeleton className="h-10 w-full" />
			<Skeleton className="h-72 w-full max-w-2xl" />
		</div>
	);
}

export default async function SettingsPage() {
	const session = await getSession();

	if (!session) {
		redirect("/sign-in");
	}

	return (
		<Suspense fallback={<SettingsSkeleton />}>
			<SettingsContent
				userId={session.user.id}
				name={session.user.name}
				email={session.user.email}
				createdAt={session.user.createdAt.toISOString()}
			/>
		</Suspense>
	);
}
