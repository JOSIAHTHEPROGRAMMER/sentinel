import { Callout, List, P, Table } from "./prose";
import type { DocPage } from "./types";

export const contentPages: DocPage[] = [
	{
		path: "/docs",
		title: "Getting started",
		description:
			"Create an account, add your first monitor and read the results.",
		group: "Getting started",
		sections: [
			{
				id: "create-an-account",
				title: "Create an account",
				body: (
					<>
						<P>
							Sign up with your name, an email address and a password of at
							least 8 characters. You are asked to read and accept the Terms of
							Service and the Privacy Policy before the account is created.
						</P>
					</>
				),
			},
			{
				id: "add-a-monitor",
				title: "Add a monitor",
				body: (
					<>
						<List ordered>
							<li>Open Monitors and choose Add monitor.</li>
							<li>Enter a name, the URL to check, and optionally a project.</li>
							<li>Create the monitor.</li>
						</List>
						<P>
							The interval and timeout start from your monitoring defaults in
							Settings. You can change them, and the incident sensitivity, in
							the monitor&apos;s Configuration tab.
						</P>
						<P>
							The first check runs on the next cycle of the monitoring worker.
							Until then the monitor shows as Waiting for first check.
						</P>
					</>
				),
			},
			{
				id: "read-the-results",
				title: "Read the results",
				body: (
					<>
						<P>
							The Overview opens with one line that states whether your monitors
							are operational. Open incidents are listed under it, and each one
							links to its detail page.
						</P>
						<P>
							Below that are uptime, average response time and a response-time
							chart for the period you choose, then your monitors with problems
							listed first. Selecting a row opens that monitor.
						</P>
					</>
				),
			},
		],
	},
	{
		path: "/docs/monitors",
		title: "Monitors",
		description:
			"What a monitor checks, how its status is decided, and which URLs are allowed.",
		group: "Guides",
		sections: [
			{
				id: "configuration",
				title: "Configuration",
				body: (
					<Table
						head={["Setting", "Range", "Meaning"]}
						rows={[
							{
								id: "name",
								cells: [
									"Name",
									"1 to 100 characters",
									"Shown in lists and incidents.",
								],
							},
							{
								id: "url",
								cells: [
									"URL",
									"Public HTTP or HTTPS",
									"The endpoint that is requested.",
								],
							},
							{
								id: "interval",
								cells: [
									"Check interval",
									"60 to 86400 seconds",
									"How often the endpoint is checked.",
								],
							},
							{
								id: "timeout",
								cells: [
									"Request timeout",
									"1000 to 30000 ms",
									"How long to wait before the check counts as a timeout.",
								],
							},
							{
								id: "failures",
								cells: [
									"Failures before an incident",
									"1 to 10",
									"Failed checks in a row that open an incident.",
								],
							},
							{
								id: "successes",
								cells: [
									"Successes before recovery",
									"1 to 10",
									"Successful checks in a row that resolve an incident.",
								],
							},
						]}
					/>
				),
			},
			{
				id: "status",
				title: "Status",
				body: (
					<Table
						head={["Status", "Meaning"]}
						rows={[
							{
								id: "operational",
								cells: ["Operational", "The latest check succeeded."],
							},
							{
								id: "down",
								cells: [
									"Down",
									"The latest check failed: a bad response, a timeout or an error.",
								],
							},
							{
								id: "stale",
								cells: [
									"No recent checks",
									"A check was expected but none has been recorded. This usually means the monitoring worker is not running.",
								],
							},
							{
								id: "waiting",
								cells: [
									"Waiting for first check",
									"The monitor is new and has not been checked yet.",
								],
							},
							{
								id: "paused",
								cells: [
									"Paused",
									"The monitor is switched off and no checks run.",
								],
							},
						]}
					/>
				),
			},
			{
				id: "allowed-urls",
				title: "Which URLs are allowed",
				body: (
					<>
						<P>
							A monitor makes requests from Sentinel&apos;s servers, so the
							target is restricted to public addresses.
						</P>
						<List>
							<li>Only HTTP and HTTPS URLs are accepted.</li>
							<li>
								Private, internal and loopback addresses are rejected. The
								address a hostname resolves to is checked when you save the
								monitor and again every time a check connects.
							</li>
							<li>
								Redirects are followed up to 3 times, and every destination is
								checked again.
							</li>
							<li>
								Only the start of a response body is read, and a large body is
								not treated as a failure.
							</li>
							<li>Any port on a public host is allowed.</li>
						</List>
					</>
				),
			},
			{
				id: "pausing-and-deleting",
				title: "Pausing and deleting",
				body: (
					<>
						<P>
							Turn off Monitor enabled in the Configuration tab to pause a
							monitor. Checks stop, and its status becomes Paused.
						</P>
						<P>
							Deleting a monitor removes it from your lists and statistics. Its
							stored data is removed when your account is deleted.
						</P>
					</>
				),
			},
		],
	},
	{
		path: "/docs/incidents",
		title: "Incidents",
		description: "How incidents open and resolve, and how their times are set.",
		group: "Guides",
		sections: [
			{
				id: "opening",
				title: "When an incident opens",
				body: (
					<>
						<P>
							Every check ends as up, down, timeout or error. Any result other
							than up counts as a failure. When the number of failures in a row
							reaches the monitor&apos;s failure threshold, an incident opens.
						</P>
						<P>A monitor has at most one open incident at a time.</P>
					</>
				),
			},
			{
				id: "start-time",
				title: "The start time",
				body: (
					<P>
						An incident is dated from the first failed check of the streak that
						opened it, not from the moment the threshold was reached. With a
						threshold of 3, the incident starts at the first of the three
						failures, so its duration is not shortened by your sensitivity
						setting.
					</P>
				),
			},
			{
				id: "resolving",
				title: "When an incident resolves",
				body: (
					<>
						<P>
							When the number of successful checks in a row reaches the recovery
							threshold, the incident resolves. Its resolved time is the first
							success of that streak.
						</P>
						<P>
							The incident page lists the checks recorded during the incident
							(the first 100, oldest first) and the first checks after recovery.
						</P>
					</>
				),
			},
			{
				id: "gaps",
				title: "Gaps in checking",
				body: (
					<>
						<P>
							If checks stop for longer than two intervals plus 60 seconds, for
							example because the worker was offline, counting starts again
							afterwards. Checks from before and after a gap are never joined
							into one streak.
						</P>
						<Callout>
							Changing the thresholds applies from the next check and never
							alters an incident that is already open.
						</Callout>
					</>
				),
			},
		],
	},
	{
		path: "/docs/projects",
		title: "Projects",
		description: "Group related monitors and review them together.",
		group: "Guides",
		sections: [
			{
				id: "grouping",
				title: "Grouping monitors",
				body: (
					<P>
						A project groups related monitors, such as everything behind one
						website. Choose a project when you create a monitor, or change it
						later in the monitor&apos;s Configuration tab. A monitor without a
						project is standalone.
					</P>
				),
			},
			{
				id: "project-page",
				title: "The project page",
				body: (
					<P>
						A project shows how many monitors it has, its open incidents, and
						uptime and average response time for the last 24 hours. Its monitors
						are listed with the ones that have problems first.
					</P>
				),
			},
			{
				id: "deleting",
				title: "Deleting a project",
				body: (
					<P>
						Deleting a project makes its monitors standalone. They keep their
						settings and their check history.
					</P>
				),
			},
		],
	},
	{
		path: "/docs/metrics",
		title: "Metrics",
		description: "How uptime, response time and the chart are calculated.",
		group: "Guides",
		sections: [
			{
				id: "uptime",
				title: "Uptime",
				body: (
					<>
						<P>
							Uptime is successful checks divided by all checks in the period,
							shown rounded down to two decimals. Timeouts and errors count as
							down. With no checks in the period there is no uptime to show.
						</P>
						<P>
							Only recorded checks are counted. If checking was interrupted, the
							missing checks are not counted as downtime.
						</P>
					</>
				),
			},
			{
				id: "response-time",
				title: "Average response time",
				body: (
					<P>
						Average response time uses successful checks only, so failures and
						timeouts do not distort it.
					</P>
				),
			},
			{
				id: "periods",
				title: "Periods",
				body: (
					<>
						<P>
							The Overview offers 24 hours, 7 days and 30 days. A monitor&apos;s
							Performance tab adds a custom range from 1 hour to 90 days, in
							your local time.
						</P>
						<P>
							The chart groups checks into intervals: hourly for short periods,
							then 6-hour and daily intervals for longer ones. Its color shows
							how many checks in an interval passed.
						</P>
					</>
				),
			},
			{
				id: "slow",
				title: "Unusually slow intervals",
				body: (
					<P>
						An interval is marked unusually slow when its average is above twice
						the median of the period and at least 500 ms, and only when the
						period has at least 5 intervals with data.
					</P>
				),
			},
			{
				id: "open-incidents",
				title: "Open incidents",
				body: (
					<P>
						The open incidents figure is the current count and does not depend
						on the selected period. The started and resolved counts do.
					</P>
				),
			},
		],
	},
	{
		path: "/docs/account",
		title: "Account and deletion",
		description: "Profile, password and deleting your account.",
		group: "Guides",
		sections: [
			{
				id: "settings",
				title: "Settings",
				body: (
					<List>
						<li>
							Profile: change your name. Your email address cannot be changed.
						</li>
						<li>
							Monitoring defaults: the interval and timeout new monitors start
							with. Existing monitors keep their own values.
						</li>
						<li>
							Security: change your password. This signs you out of all other
							devices.
						</li>
					</List>
				),
			},
			{
				id: "deleting-your-account",
				title: "Deleting your account",
				body: (
					<>
						<P>
							In Settings, choose Delete account, then confirm with your
							password and by typing your email address. Your sessions end
							immediately.
						</P>
						<P>
							Nothing is removed straight away. A grace period starts (30 days
							by default). To keep your account, sign in again before it ends
							and choose Cancel deletion in the banner. When the period ends,
							your monitors, projects, history, incidents and settings are
							permanently removed.
						</P>
					</>
				),
			},
		],
	},
	{
		path: "/docs/retention",
		title: "Data retention",
		description: "How long Sentinel keeps your data.",
		group: "Reference",
		sections: [
			{
				id: "check-results",
				title: "Check results",
				body: (
					<P>
						Individual check results are kept for 90 days. This is why the
						longest custom range is 90 days.
					</P>
				),
			},
			{
				id: "hourly-summaries",
				title: "Hourly summaries",
				body: (
					<P>
						Before a result is removed it is summarized into hourly totals: the
						number of checks, the number that succeeded and the response-time
						sums. Summaries are kept for 400 days. They are also what the 7-day
						and 30-day Overview figures read for older hours, so those figures
						are the same as if they were counted from individual results.
						Cleanup runs automatically about once an hour.
					</P>
				),
			},
			{
				id: "incidents-and-accounts",
				title: "Incidents and accounts",
				body: (
					<P>
						Incidents are kept until your account is deleted. Deleting your
						account removes everything linked to it after the grace period.
					</P>
				),
			},
		],
	},
	{
		path: "/docs/limits",
		title: "Limits",
		description: "The limits that apply to every account.",
		group: "Reference",
		sections: [
			{
				id: "limits",
				title: "Limits",
				body: (
					<Table
						head={["Limit", "Value"]}
						rows={[
							{
								id: "monitors",
								cells: [
									"Monitors per account",
									"50 (deleted monitors do not count)",
								],
							},
							{
								id: "interval",
								cells: ["Check interval", "60 seconds to 24 hours"],
							},
							{ id: "timeout", cells: ["Request timeout", "1 to 30 seconds"] },
							{ id: "redirects", cells: ["Redirects followed", "3"] },
							{
								id: "history",
								cells: [
									"Check results kept",
									"90 days, then hourly summaries for 400 days",
								],
							},
							{
								id: "range",
								cells: ["Custom range", "1 hour to 90 days"],
							},
							{
								id: "writes",
								cells: [
									"Changes (create, update, delete)",
									"30 requests per minute per account",
								],
							},
							{
								id: "deletion",
								cells: ["Account deletion requests", "5 per 10 minutes"],
							},
							{
								id: "signup",
								cells: ["Sign-ups", "10 per hour per IP address"],
							},
						]}
					/>
				),
			},
		],
	},
];
