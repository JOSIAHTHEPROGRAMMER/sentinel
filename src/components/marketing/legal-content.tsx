import type { LegalSection } from "./legal-sections";

export const LEGAL_UPDATED = "29 November 2026";

export const privacySections: LegalSection[] = [
	{
		title: "Who we are",
		body: (
			<p>
				Sentinel is operated by Sentinel Systems Ltd, 100 Example Avenue, Suite
				4, Springfield. Contact privacy@sentinel.example with any question about
				this policy.
			</p>
		),
	},
	{
		title: "What we collect",
		body: (
			<>
				<p>
					Account data: your name, your email address, and a hashed form of your
					password. We never store your password in readable form.
				</p>
				<p>
					Monitoring data: the monitors, projects and settings you create, and
					the results of each check (time, status, HTTP code, response time and
					any error message), plus incidents derived from them.
				</p>
				<p>
					Technical data: your IP address is used briefly for rate limiting on
					sign-in and sign-up, and sessions are tracked through a cookie.
				</p>
			</>
		),
	},
	{
		title: "How we use it",
		body: (
			<p>
				Only to provide the service: authenticating you, running your checks,
				showing your results and protecting the service from abuse. We do not
				sell your data and we do not show advertising.
			</p>
		),
	},
	{
		title: "Cookies",
		body: (
			<p>
				Sentinel uses a session cookie that keeps you signed in. It is needed
				for the service to work. We do not use advertising or cross-site
				tracking cookies.
			</p>
		),
	},
	{
		title: "Retention",
		body: (
			<>
				<p>
					Individual check results are kept for 90 days. After that they are
					summarized into hourly totals (counts and response-time sums), which
					are kept for 400 days and then deleted. Incidents are kept until your
					account is deleted.
				</p>
				<p>
					Deleting a monitor removes it from your lists and statistics. Its
					stored data is removed when your account is deleted.
				</p>
			</>
		),
	},
	{
		title: "Deleting your account",
		body: (
			<p>
				You can request deletion in Settings, after confirming your password and
				email address. Deletion starts a grace period (30 days by default)
				during which you can cancel by signing in. When it ends, your account
				and all data linked to it are permanently removed.
			</p>
		),
	},
	{
		title: "Security",
		body: (
			<p>
				Each account's data is isolated at the database level, passwords are
				hashed, sign-in and write requests are rate limited, and monitors can
				only target public addresses. No system is perfectly secure, and we will
				tell you about a breach that affects you.
			</p>
		),
	},
	{
		title: "Your rights",
		body: (
			<p>
				You can see your data in the application, correct your name in Settings,
				and delete your account at any time. For other requests, such as an
				export, email privacy@sentinel.example.
			</p>
		),
	},
	{
		title: "Changes",
		body: (
			<p>
				If we change this policy in a way that matters, we will update the date
				above and tell signed-in users.
			</p>
		),
	},
];

export const termsSections: LegalSection[] = [
	{
		title: "The service",
		body: (
			<p>
				Sentinel checks endpoints you choose on a schedule and reports the
				results and incidents. It is provided as is, and is offered without a
				service-level guarantee.
			</p>
		),
	},
	{
		title: "Your account",
		body: (
			<p>
				You are responsible for your credentials and for activity under your
				account. Give accurate information and keep your password private. You
				must be allowed to enter into this agreement.
			</p>
		),
	},
	{
		title: "Acceptable use",
		body: (
			<>
				<p>
					Only monitor endpoints you own or are authorized to monitor. Do not
					use Sentinel to attack, overload or probe other systems, to reach
					private or internal networks, or to avoid its protections.
				</p>
				<p>
					Limits apply, including a maximum of 50 monitors per account and rate
					limits on sign-in and writes. We may suspend an account that abuses
					the service.
				</p>
			</>
		),
	},
	{
		title: "Accuracy of results",
		body: (
			<p>
				Checks run from our infrastructure and reflect what it can reach at that
				moment. If the checking service is interrupted, checks are not recorded
				for that time, and those gaps are not counted as downtime. Use Sentinel
				as one signal, not as the only way you learn about outages.
			</p>
		),
	},
	{
		title: "Your data",
		body: (
			<p>
				You own your data. How we handle it is described in the privacy policy,
				including retention and account deletion.
			</p>
		),
	},
	{
		title: "Availability and changes",
		body: (
			<p>
				We may change or stop features, and will try to give notice of changes
				that affect you. We may perform maintenance that interrupts the service.
			</p>
		),
	},
	{
		title: "Liability",
		body: (
			<p>
				To the extent the law allows, Sentinel Systems Ltd is not liable for
				indirect or consequential loss, or for loss caused by an outage that
				went unreported. Our total liability is limited to the amount you paid
				for the service, which for a free account is nothing.
			</p>
		),
	},
	{
		title: "Ending your use",
		body: (
			<p>
				You can delete your account at any time in Settings. We may end access
				for a breach of these terms.
			</p>
		),
	},
	{
		title: "Contact",
		body: (
			<p>
				Questions about these terms: contact@sentinel.example, or write to 100
				Example Avenue, Suite 4, Springfield.
			</p>
		),
	},
];
