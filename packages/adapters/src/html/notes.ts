/*
 * Margin notes: an `<aside>` right after a paragraph or a list. Each one is
 * numbered, and the text it follows ends with the link that calls it.
 */

const NOTES = /((?:<\/\w+>\s*)*)((?:<aside>.*?<\/aside>\s*)+)/gs;

/** Numbers the notes of an article already sanitised, whose asides carry no attributes. */
export const withNotes = (html: string): string => {
	let count = 0;
	return html.replace(NOTES, (_, closing: string, asides: string) => {
		const end = closing.search(/<\/(?:p|li)>/);
		if (end < 0) throw new Error(`A note must go right after a paragraph: ${asides}`);
		let calls = '';
		const notes = asides.trim().replace(/<aside>(<p>)?/g, (_, paragraph = '') => {
			const id = `note-${++count}`;
			calls += `<sup><a href="#${id}" role="doc-noteref">${count}</a></sup>`;
			return `<aside id="${id}" role="doc-footnote">${paragraph}<b>${count}</b> `;
		});
		return `${closing.slice(0, end)}${calls}${closing.slice(end)}<div class="notes">${notes}</div>`;
	});
};

/** A paragraph and its notes share a box, so they sit side by side where they fit. */
export const besideNotes = (html: string): string =>
	html.replace(
		/(<p>(?:(?!<\/p>).)*<\/p>)\s*(<div class="notes">.*?<\/div>)/gs,
		'<div class="noted">$1$2</div>'
	);
