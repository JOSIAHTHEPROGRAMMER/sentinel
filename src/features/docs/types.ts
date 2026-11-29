import type { ReactNode } from "react";

export type DocSection = {
	id: string;
	title: string;
	body: ReactNode;
};

export type DocPage = {
	path: string;
	title: string;
	description: string;
	group: string;
	sections: DocSection[];
};

export type DocNavGroup = {
	title: string;
	items: { title: string; path: string }[];
};
