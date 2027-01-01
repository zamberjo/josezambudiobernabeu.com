import { renderMermaidSVG } from 'beautiful-mermaid';
import { decodeHTML, escapeAttribute, escapeText } from 'entities';
import sanitizeHtml from 'sanitize-html';

/*
 * Code blocks in the languages below become figures at build time. The result
 * is static markup with its colours inside, so the browser runs no script and
 * an RSS reader shows it too.
 */

/** `index` tells the figures of one article apart. */
type Figure = (source: string, index: number) => string;

const INK = '#201e1d';
const PAPER = '#f3f2f2';
const GREY = '#605d5d';

const COLORS: Record<string, string> = {
	'--bg': PAPER,
	'--_arrow': INK,
	'--_line': INK,
	'--_text': INK,
	'--_text-sec': GREY,
	'--_text-muted': GREY,
	'--_text-faint': GREY,
	'--_node-fill': PAPER,
	'--_node-stroke': INK,
	'--_group-fill': 'none',
	'--_group-hdr': 'none',
	'--_inner-stroke': 'none',
	'--_key-badge': '#e6e4e3'
};

const SVG: sanitizeHtml.IOptions = {
	allowedTags:
		'svg defs marker g rect circle ellipse line polyline polygon path text tspan title'.split(' '),
	allowedAttributes: {
		'*': (
			'viewBox width height id class role aria-label markerWidth markerHeight refX refY orient ' +
			'points d x y x1 y1 x2 y2 cx cy r rx ry dx dy transform fill stroke stroke-width ' +
			'stroke-linejoin stroke-linecap stroke-dasharray opacity marker-start marker-end ' +
			'text-anchor dominant-baseline font-size font-weight font-style'
		).split(' ')
	},
	parser: { lowerCaseTags: false, lowerCaseAttributeNames: false }
};

/** The library ignores an arrow with no spaces around it, so the diagram would lose it silently. */
const CRAMPED_ARROW = /[\w\])}](?:-->|---|-\.->|==>)|(?:-->|---|-\.->|==>)[\w[({]/;

const attribute = (tag: string, name: string): string =>
	decodeHTML(new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1] ?? '');

/** The diagram in words, for screen readers: its arrows, or its texts if it has none. */
const describe = (svg: string): string => {
	const oneLine = (text: string) => text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
	const labels = new Map(
		[...svg.matchAll(/<g class="node"[^>]*>/g)].map(([tag]) => [
			attribute(tag, 'data-id'),
			oneLine(attribute(tag, 'data-label'))
		])
	);
	const edges = [...svg.matchAll(/<polyline class="edge"[^>]*>/g)].map(([tag]) => {
		const [from, to] = ['data-from', 'data-to'].map((name) => {
			const id = attribute(tag, name);
			return labels.get(id) ?? id;
		});
		const label = oneLine(attribute(tag, 'data-label'));
		return `${from} → ${to}${label && ` (${label})`}`;
	});
	const texts = () =>
		[...svg.matchAll(/<text[^>]*>(.*?)<\/text>/gs)].map(([, text]) =>
			oneLine(decodeHTML(text!.replaceAll('</tspan><tspan', '</tspan> <tspan')))
		);
	return (edges.length ? edges : texts()).join('; ');
};

/** The layout leaves blank space under some diagrams: this is where the lowest shape ends. */
const bottom = (svg: string): number => {
	const number = (tag: string, name: string) => Number(attribute(tag, name)) || 0;
	const shapes = svg.replace(/<defs>.*?<\/defs>/s, '').match(/<[a-z]+ [^>]*>/g) ?? [];
	return Math.max(
		...shapes.slice(1).flatMap((tag) => [
			number(tag, 'y') + number(tag, 'height'),
			number(tag, 'cy') + number(tag, 'r') + number(tag, 'ry'),
			number(tag, 'y1'),
			number(tag, 'y2'),
			...attribute(tag, 'points')
				.split(' ')
				.map((point) => Number(point.split(',')[1]) || 0)
		])
	);
};

const diagram: Figure = (source, index) => {
	if (/^(?:graph|flowchart)/.test(source) && CRAMPED_ARROW.test(source.replace(/"[^"]*"/g, '')))
		throw new Error('put a space on each side of every arrow: "A --> B"');

	const svg = renderMermaidSVG(source, { padding: 4, nodeSpacing: 28, layerSpacing: 52 });
	const [width, full] = attribute(svg, 'viewBox').split(' ').slice(2).map(Number) as [
		number,
		number
	];
	const height = Math.min(full, bottom(svg) + 4);

	const themed = svg
		.replace(/<style>.*?<\/style>/s, '')
		.replace(/<svg [^>]*>/, `<svg role="img" viewBox="0 0 ${width} ${height}">`)
		.replace(/<polygon [^>]*stroke-linejoin[^>]*>/g, (tag) =>
			tag.replace(/ stroke(?:-\w+)?="[^"]*"/g, '')
		)
		.replace(/<rect [^>]*>/g, (tag) => tag.replace(/ r[xy]="[^"]*"/g, ''))
		.replace(/ stroke-width="(?:0\.75|1)"/g, ' stroke-width="1.5"')
		.replace(/var\((--[\w-]+)\)/g, (_, name: string) => COLORS[name] ?? INK)
		.replace(/arrowhead/g, `arrow-${index}`);

	// Never smaller than drawn, so its text stays readable: on a phone it scrolls.
	const size = `min-width:${Math.ceil(width)}px;width:${Math.ceil(width * 1.2)}px`;
	const clean = sanitizeHtml(themed, SVG).replace(
		'<svg role="img"',
		`<svg role="img" aria-label="${escapeAttribute(describe(svg))}" style="${size}"`
	);
	return `<div class="diagram" tabindex="0">${clean}</div>`;
};

/**
 * Reads "2,16" and "2.16" alike. "1.006" could be either a thousand or barely
 * one, so it is refused rather than drawn a thousand times off.
 */
const toNumber = (text: string): number => {
	const [whole, ...rest] = text.split(/[.,]/);
	const last = rest.at(-1);
	if (last === undefined) return Number(text);
	const separators = new Set(text.replace(/\d/g, ''));
	if (separators.size === 1 && rest.length > 1) return Number(text.replace(/[.,]/g, ''));
	if (rest.length === 1 && last.length === 3 && Number(whole) > 0)
		throw new Error(`"${text}" is ambiguous: write it without a thousands separator`);
	return Number(`${text.slice(0, -last.length - 1).replace(/[.,]/g, '')}.${last}`);
};

const BAR = /^(\*\s*)?(.+):\s*(\d[\d.,]*(?<=\d))\s*(\D.*)?$/;

/**
 * Horizontal bars on one scale: `label: value unit` lines, a blank line between
 * groups, an optional first line as the group's title, and `*` on the bar that
 * matters. It is a list of real text, so it still reads without the stylesheet.
 */
const chart: Figure = (source) => {
	const groups = source.split(/\n\s*\n/).map((block) => {
		const lines = block.split('\n').map((line) => line.trim());
		const title = lines[0]!.includes(':') ? undefined : lines.shift();
		const bars = lines.map((line) => {
			const [, main, label, value, unit = ''] = BAR.exec(line) ?? [];
			if (!label || !value) throw new Error(`"${line}" is not "label: number unit"`);
			return { main: !!main, label, value: toNumber(value), unit, text: `${value} ${unit}`.trim() };
		});
		if (!bars.length) throw new Error(`"${title}" has no bars`);
		return { title, bars };
	});

	const bars = groups.flatMap((group) => group.bars);
	const units = [...new Set(bars.map(({ unit }) => unit))];
	if (units.length > 1)
		throw new Error(`one scale needs one unit, and there are several: ${units.join(', ')}`);

	const max = Math.max(...bars.map(({ value }) => value)) || 1;
	const highlights = bars.some(({ main }) => main);
	const list = groups.map(({ title, bars }) => {
		const items = bars.map(
			({ main, label, value, text }) =>
				`<dt>${escapeText(label)}</dt><dd${highlights && !main ? ' class="other"' : ''} style="--v:${Number((value / max).toFixed(4))}">${escapeText(text)}</dd>`
		);
		return `${title ? `<p><strong>${escapeText(title)}</strong></p>` : ''}<dl>${items.join('')}</dl>`;
	});
	const widest = Math.max(...bars.map(({ text }) => text.length));
	return `<div class="chart" style="--value:${widest + 1}ch">${list.join('')}</div>`;
};

const FIGURES: Record<string, Figure> = { mermaid: diagram, chart };

const BLOCK = new RegExp(
	`<pre><code class="language-(${Object.keys(FIGURES).join('|')})">(.*?)</code></pre>`,
	'gs'
);

/** Every figure's source, to leave it out of the word count. */
export const withoutFigures = (html: string): string => html.replace(BLOCK, '');

/**
 * Draws the figures of an article already sanitised, where a `<` in the text is
 * always escaped. A `caption:` line in any of them becomes its caption.
 */
export const withFigures = (html: string): string => {
	let index = 0;
	return html.replace(BLOCK, (_, language: string, escaped: string) => {
		const source = decodeHTML(escaped);
		const caption = /^[ \t]*caption:(.*)$/m.exec(source)?.[1]?.trim();
		try {
			const drawn = FIGURES[language]!(source.replace(/^[ \t]*caption:.*\n?/m, '').trim(), ++index);
			return `<figure>${drawn}${caption ? `<figcaption>${escapeText(caption)}</figcaption>` : ''}</figure>`;
		} catch (error) {
			throw new Error(
				`Invalid "${language}" block: ${error instanceof Error ? error.message : error}\n${source}`,
				{ cause: error }
			);
		}
	});
};
