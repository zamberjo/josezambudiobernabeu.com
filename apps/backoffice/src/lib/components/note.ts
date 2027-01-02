import { Node } from '@tiptap/core';

/** A margin note: an `<aside>` after its paragraph. The web numbers it. */
export const Note = Node.create({
	name: 'note',
	group: 'block',
	content: 'inline*',
	parseHTML: () => [{ tag: 'aside' }],
	renderHTML: () => ['aside', 0]
});
