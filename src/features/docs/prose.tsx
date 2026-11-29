import type { ReactNode } from "react";

export function P({ children }: { children: ReactNode }) {
	return <p className="text-sm leading-6 text-fg-muted">{children}</p>;
}

export function C({ children }: { children: ReactNode }) {
	return (
		<code className="rounded-control bg-raised px-1 py-0.5 font-mono text-xs text-fg">
			{children}
		</code>
	);
}

export function Pre({ children }: { children: string }) {
	return (
		<pre className="table-scroll overflow-x-auto rounded-panel border border-border bg-surface p-4 font-mono text-xs leading-5 text-fg">
			<code>{children}</code>
		</pre>
	);
}

export function List({
	children,
	ordered = false,
}: {
	children: ReactNode;
	ordered?: boolean;
}) {
	const Tag = ordered ? "ol" : "ul";

	return (
		<Tag
			className={`space-y-1.5 pl-5 text-sm leading-6 text-fg-muted ${
				ordered ? "list-decimal" : "list-disc"
			}`}
		>
			{children}
		</Tag>
	);
}

export function Callout({ children }: { children: ReactNode }) {
	return (
		<div className="rounded-control border-l-2 border-accent bg-raised px-4 py-3 text-sm leading-6 text-fg-muted">
			{children}
		</div>
	);
}

type TableProps = {
	head: string[];
	rows: { id: string; cells: ReactNode[] }[];
};

export function Table({ head, rows }: TableProps) {
	return (
		<div className="table-scroll overflow-x-auto rounded-panel border border-border">
			<table className="w-full text-left text-sm">
				<thead>
					<tr className="border-b border-border bg-surface">
						{head.map((title) => (
							<th
								key={title}
								scope="col"
								className="h-9 px-4 text-xs font-medium whitespace-nowrap text-fg-subtle"
							>
								{title}
							</th>
						))}
					</tr>
				</thead>
				<tbody className="divide-y divide-border">
					{rows.map((row) => (
						<tr key={row.id}>
							{row.cells.map((cell, position) => (
								<td
									key={head[position]}
									className="px-4 py-2.5 align-top leading-6 text-fg-muted"
								>
									{cell}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

export function Endpoint({
	method,
	path,
	children,
}: {
	method: string;
	path: string;
	children: ReactNode;
}) {
	return (
		<div className="rounded-panel border border-border bg-surface">
			<div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-2.5 font-mono text-xs">
				<span className="font-medium text-accent-text">{method}</span>
				<span className="text-fg">{path}</span>
			</div>
			<div className="space-y-3 p-4">{children}</div>
		</div>
	);
}
