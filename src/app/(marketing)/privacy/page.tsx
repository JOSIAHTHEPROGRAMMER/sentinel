import type { Metadata } from "next";
import {
	LEGAL_UPDATED,
	privacySections,
} from "@/components/marketing/legal-content";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
	title: "Privacy policy",
	description: "What Sentinel stores, why, and for how long.",
};

export default function PrivacyPage() {
	return (
		<LegalPage
			title="Privacy policy"
			description="This policy explains what personal data Sentinel handles and how you can control it."
			updated={LEGAL_UPDATED}
			sections={privacySections}
		/>
	);
}
