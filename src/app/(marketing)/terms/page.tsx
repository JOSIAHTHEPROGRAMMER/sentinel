import type { Metadata } from "next";
import {
	LEGAL_UPDATED,
	termsSections,
} from "@/components/marketing/legal-content";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
	title: "Terms of service",
	description: "The rules for using Sentinel.",
};

export default function TermsPage() {
	return (
		<LegalPage
			title="Terms of service"
			description="By creating an account or using Sentinel you agree to these terms."
			updated={LEGAL_UPDATED}
			sections={termsSections}
		/>
	);
}
