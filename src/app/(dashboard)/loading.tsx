import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
	return (
		<div aria-busy="true" className="space-y-6">
			<div className="flex items-center justify-between">
				<Skeleton className="h-7 w-40" />
				<Skeleton className="h-9 w-32" />
			</div>
			<Skeleton className="h-28 w-full" />
			<Skeleton className="h-72 w-full" />
		</div>
	);
}
