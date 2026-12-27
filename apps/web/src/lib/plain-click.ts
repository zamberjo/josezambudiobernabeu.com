/**
 * Whether a click on a link is ours to handle. With a modifier or another
 * button the visitor wants a new tab or a download, which is the browser's.
 */
export const isPlainClick = (event: MouseEvent): boolean =>
	event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
