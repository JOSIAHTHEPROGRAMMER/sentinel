import { apiPage } from "./api-content";
import { contentPages } from "./content";
import type { DocNavGroup, DocPage } from "./types";

export const docPages: DocPage[] = [...contentPages, apiPage];

export function findDocPage(path: string): DocPage | undefined {
	return docPages.find((page) => page.path === path);
}

export function getNeighbours(path: string) {
	const index = docPages.findIndex((page) => page.path === path);

	return {
		previous: index > 0 ? docPages[index - 1] : undefined,
		next: index >= 0 ? docPages[index + 1] : undefined,
	};
}

export const docNav: DocNavGroup[] = docPages.reduce<DocNavGroup[]>(
	(groups, page) => {
		const existing = groups.find((group) => group.title === page.group);
		const item = { title: page.title, path: page.path };

		if (existing) {
			existing.items.push(item);
		} else {
			groups.push({ title: page.group, items: [item] });
		}

		return groups;
	},
	[],
);
