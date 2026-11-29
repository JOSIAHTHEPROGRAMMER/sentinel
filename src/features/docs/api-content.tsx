import { C, Callout, Endpoint, List, P, Pre, Table } from "./prose";
import type { DocPage } from "./types";

export const apiPage: DocPage = {
	path: "/docs/api",
	title: "API reference",
	description: "The HTTP endpoints the Sentinel application uses.",
	group: "Reference",
	sections: [
		{
			id: "overview",
			title: "Overview",
			body: (
				<>
					<P>
						These are the endpoints behind the Sentinel interface. They use JSON
						and authenticate with the session cookie you get by signing in.
						There are no API keys, so they are meant to be called from a
						signed-in browser session.
					</P>
					<Callout>
						Errors use one shape: <C>{`{ "error": "message" }`}</C>.
					</Callout>
					<Table
						head={["Status", "Meaning"]}
						rows={[
							{
								id: "400",
								cells: ["400", "The request is invalid. The message says why."],
							},
							{ id: "401", cells: ["401", "You are not signed in."] },
							{
								id: "403",
								cells: ["403", "A limit was reached, such as 50 monitors."],
							},
							{
								id: "404",
								cells: ["404", "The item does not exist, or is not yours."],
							},
							{ id: "413", cells: ["413", "The request body is too large."] },
							{
								id: "429",
								cells: ["429", "Too many changes. Wait and try again."],
							},
						]}
					/>
					<P>
						Requests that change data (create, update, delete) share one limit
						of 30 per minute per account. Reads are not limited. Identifiers are
						UUIDs, and timestamps are ISO 8601 strings.
					</P>
				</>
			),
		},
		{
			id: "monitors",
			title: "Monitors",
			body: (
				<div className="space-y-4">
					<Endpoint method="GET" path="/api/monitors">
						<P>
							Lists your monitors, oldest first. Deleted monitors are not
							included.
						</P>
						<Pre>{`{
  "monitors": [
    {
      "id": "…", "projectId": null, "name": "Production API",
      "url": "https://api.example.com/health", "enabled": true,
      "intervalSeconds": 300, "timeoutMs": 10000,
      "createdAt": "…", "updatedAt": "…"
    }
  ]
}`}</Pre>
					</Endpoint>

					<Endpoint method="POST" path="/api/monitors">
						<P>
							Creates a monitor. The body is at most 8 KB and accepts only these
							fields. The interval and timeout come from your monitoring
							defaults.
						</P>
						<Table
							head={["Field", "Type", "Rules"]}
							rows={[
								{
									id: "name",
									cells: [
										<C key="n">name</C>,
										"string",
										"Required. 1 to 100 characters.",
									],
								},
								{
									id: "url",
									cells: [
										<C key="u">url</C>,
										"string",
										"Required. A public HTTP or HTTPS URL.",
									],
								},
								{
									id: "projectId",
									cells: [
										<C key="p">projectId</C>,
										"string or null",
										"Optional. One of your projects.",
									],
								},
							]}
						/>
						<P>
							Returns <C>201</C> with{" "}
							<C>{`{ "monitor": { id, projectId, name, url, enabled, createdAt } }`}</C>
							. An unknown project returns 404, and the 50-monitor limit returns
							403.
						</P>
					</Endpoint>

					<Endpoint method="GET" path="/api/monitors/{id}">
						<P>
							Returns one monitor, including <C>failureThreshold</C> and{" "}
							<C>recoveryThreshold</C>, as <C>{`{ "monitor": {…} }`}</C>.
						</P>
					</Endpoint>

					<Endpoint method="PATCH" path="/api/monitors/{id}">
						<P>
							Updates a monitor. Send at least one of these fields, and no
							others.
						</P>
						<Table
							head={["Field", "Type", "Rules"]}
							rows={[
								{
									id: "name",
									cells: [
										<C key="n">name</C>,
										"string",
										"1 to 100 characters.",
									],
								},
								{
									id: "url",
									cells: [
										<C key="u">url</C>,
										"string",
										"A public HTTP or HTTPS URL.",
									],
								},
								{
									id: "enabled",
									cells: [
										<C key="e">enabled</C>,
										"boolean",
										"Pauses or resumes the monitor.",
									],
								},
								{
									id: "interval",
									cells: [
										<C key="i">intervalSeconds</C>,
										"integer",
										"60 to 86400.",
									],
								},
								{
									id: "timeout",
									cells: [
										<C key="t">timeoutMs</C>,
										"integer",
										"1000 to 30000.",
									],
								},
								{
									id: "failure",
									cells: [
										<C key="f">failureThreshold</C>,
										"integer",
										"1 to 10.",
									],
								},
								{
									id: "recovery",
									cells: [
										<C key="r">recoveryThreshold</C>,
										"integer",
										"1 to 10.",
									],
								},
								{
									id: "project",
									cells: [
										<C key="p">projectId</C>,
										"string or null",
										"One of your projects, or null for standalone.",
									],
								},
							]}
						/>
						<P>
							Returns the updated monitor as <C>{`{ "monitor": {…} }`}</C>.
						</P>
					</Endpoint>

					<Endpoint method="DELETE" path="/api/monitors/{id}">
						<P>
							Removes the monitor from your lists and statistics. Returns{" "}
							<C>{`{ "success": true }`}</C>.
						</P>
					</Endpoint>
				</div>
			),
		},
		{
			id: "checks",
			title: "Checks and performance",
			body: (
				<Endpoint method="GET" path="/api/monitors/{id}/checks">
					<P>
						Returns the data behind a monitor&apos;s Performance and History
						tabs.
					</P>
					<List>
						<li>
							<C>range</C>: <C>24h</C>, <C>7d</C> or <C>30d</C>. Anything else
							uses <C>24h</C>.
						</li>
						<li>
							<C>from</C> and <C>to</C>: a custom window as ISO timestamps, from
							1 hour to 90 days. If either is present, <C>range</C> is ignored.
							An end in the future is treated as now.
						</li>
					</List>
					<P>The response contains:</P>
					<List>
						<li>
							<C>range</C>, <C>windowStart</C> and <C>windowEnd</C>.
						</li>
						<li>
							<C>overview</C>: status, latest check time, last successful check
							and the last incident.
						</li>
						<li>
							<C>summary</C>: total, successful and failed checks, uptime and
							average response time.
						</li>
						<li>
							<C>buckets</C>: the chart intervals, each with a start time, check
							counts, average latency and a slow flag.
						</li>
						<li>
							<C>checks</C>: the 50 most recent results, whatever the window.
						</li>
					</List>
				</Endpoint>
			),
		},
		{
			id: "projects",
			title: "Projects",
			body: (
				<div className="space-y-4">
					<Endpoint method="GET" path="/api/projects">
						<P>
							Lists your projects, oldest first. Each has its monitor counts,
							open incident count and a <C>health</C> object for the last 24
							hours: total and successful checks, uptime and average response
							time.
						</P>
					</Endpoint>
					<Endpoint method="POST" path="/api/projects">
						<P>
							Creates a project. The body is at most 2 KB and accepts only{" "}
							<C>name</C>, a string of 1 to 100 characters. Returns <C>201</C>{" "}
							with <C>{`{ "project": { id, name, createdAt, updatedAt } }`}</C>.
						</P>
					</Endpoint>
				</div>
			),
		},
		{
			id: "incidents",
			title: "Incidents",
			body: (
				<Endpoint method="GET" path="/api/incidents">
					<P>
						Lists up to 100 incidents, newest first, for monitors that have not
						been deleted. Add <C>status=open</C> or <C>status=resolved</C> to
						filter. Any other value returns 400.
					</P>
					<Pre>{`{
  "incidents": [
    {
      "id": "…", "monitorId": "…", "monitorName": "Production API",
      "monitorUrl": "https://api.example.com/health",
      "startedAt": "…", "resolvedAt": null, "reason": "HTTP 503"
    }
  ]
}`}</Pre>
					<P>
						<C>resolvedAt</C> is null while the incident is open. The Incidents
						page has more filters (period, monitor and project) than this
						endpoint.
					</P>
				</Endpoint>
			),
		},
		{
			id: "settings",
			title: "Settings",
			body: (
				<div className="space-y-4">
					<Endpoint method="GET" path="/api/settings">
						<P>
							Returns your monitoring defaults as{" "}
							<C>{`{ "settings": { "defaultIntervalSeconds": 300, "defaultTimeoutMs": 10000 } }`}</C>
							.
						</P>
					</Endpoint>
					<Endpoint method="PUT" path="/api/settings">
						<P>
							Saves your monitoring defaults. The body is at most 1 KB and
							carries both values: <C>defaultIntervalSeconds</C> (60 to 86400)
							and <C>defaultTimeoutMs</C> (1000 to 30000). Returns the saved
							settings in the same shape as GET.
						</P>
					</Endpoint>
				</div>
			),
		},
	],
};
