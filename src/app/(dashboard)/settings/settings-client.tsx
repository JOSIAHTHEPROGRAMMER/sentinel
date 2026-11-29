"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, tabPanelProps } from "@/components/ui/tabs";
import type { UserSettings } from "@/lib/validation/user-settings";
import { AccountSection } from "./account-section";
import { DefaultsSection } from "./defaults-section";
import { ProfileSection } from "./profile-section";
import { SecuritySection } from "./security-section";

type SettingsClientProps = {
	name: string;
	email: string;
	createdAt: string;
	settings: UserSettings;
	pendingPurgeAfter: string | null;
};

const PREFIX = "settings";

export default function SettingsClient({
	name,
	email,
	createdAt,
	settings,
	pendingPurgeAfter,
}: SettingsClientProps) {
	const [tab, setTab] = useState("profile");

	return (
		<>
			<PageHeader title="Settings" />

			<div className="space-y-6">
				<Tabs
					idPrefix={PREFIX}
					label="Settings sections"
					value={tab}
					onChange={setTab}
					tabs={[
						{ id: "profile", label: "Profile" },
						{ id: "defaults", label: "Monitoring defaults" },
						{ id: "security", label: "Security" },
						{ id: "account", label: "Account" },
					]}
				/>

				{/* Hidden rather than unmounted so unsaved edits survive tab switches */}
				<div {...tabPanelProps(PREFIX, "profile")} hidden={tab !== "profile"}>
					<ProfileSection name={name} email={email} createdAt={createdAt} />
				</div>
				<div {...tabPanelProps(PREFIX, "defaults")} hidden={tab !== "defaults"}>
					<DefaultsSection settings={settings} />
				</div>
				<div {...tabPanelProps(PREFIX, "security")} hidden={tab !== "security"}>
					<SecuritySection />
				</div>
				<div {...tabPanelProps(PREFIX, "account")} hidden={tab !== "account"}>
					<AccountSection email={email} pendingPurgeAfter={pendingPurgeAfter} />
				</div>
			</div>
		</>
	);
}
