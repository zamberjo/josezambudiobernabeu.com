import { expect, test } from '@playwright/test';
import content from './content.ts';

/**
 * These check that the content (content/portfolio.json plus the sample posts) drives the page. The markup
 * carries no hardcoded copy of the same content.
 */

const { posts } = content;
// The built site shows published posts only; drafts are for the dev preview.
const published = posts.filter((post) => post.status === 'published');
const drafts = posts.filter((post) => post.status !== 'published');
// Crude but enough for fixtures: an article with any text between its tags.
const readable = published.filter((post) => post.body.en.replace(/<[^>]*>/g, '').trim() !== '');

test('side projects link out to their repositories', async ({ page }) => {
	await page.goto('/');
	const card = page.locator('#projects').getByRole('link', { name: 'Home hosted' });
	await expect(card).toHaveAttribute('href', 'https://github.com/zamberjo/home-hosted');
});

// Blog is the only optional section: with no published post it goes, its nav
// entry goes and the other sections renumber around the hole. These cover both states, so they hold with or without posts.
test('the blog appears only when a post is published', async ({ page }) => {
	await page.goto('/');

	const section = page.locator('#blog');
	const navLink = page.getByRole('navigation').getByRole('link', { name: 'Blog' });

	if (published.length === 0) {
		await expect(section).toHaveCount(0);
		await expect(navLink).toHaveCount(0);
	} else {
		await expect(section).toBeVisible();
		await expect(navLink.first()).toBeVisible();
	}
});

test('the sections are numbered without gaps, in the order of the nav', async ({ page }) => {
	await page.goto('/');

	const ids = ['sobre-mi', 'blog', 'projects', 'experiencia', 'skills', 'estudios'].filter(
		(id) => id !== 'blog' || published.length > 0
	);
	expect(
		await page
			.locator('#site-menu a')
			.evaluateAll((links) => links.map((a) => a.getAttribute('href')))
	).toEqual(ids.map((id) => `#${id}`));

	// The number is a CSS counter: every numbered section adds one, in that order.
	const numbered = await page
		.locator('main > .section')
		.evaluateAll((sections) =>
			sections
				.filter((section) => getComputedStyle(section).counterIncrement === 'section 1')
				.map((section) => section.id)
		);
	expect(numbered).toEqual(ids);
});

test('the reader renders the post body and index from the content', async ({ page }) => {
	test.skip(readable.length === 0, 'no post with a body written yet');

	await page.goto('/en');
	await page.locator('#blog .featured').getByRole('link').click();

	const reader = page.getByRole('dialog');
	await expect(reader).toBeVisible();
	await expect(reader.getByRole('navigation', { name: 'In this post' })).toBeVisible();
	await expect(reader.locator('.post-body h2').first()).toBeVisible();

	// The index scrolls the reader without a history entry of its own, so
	// closing still leads home.
	const last = reader.getByRole('navigation', { name: 'In this post' }).getByRole('link').last();
	await last.click();
	await expect(last).toHaveAttribute('aria-current', 'true');
	await page.keyboard.press('Escape');
	await expect(reader).toBeHidden();
	await expect(page).toHaveURL(/\/en$/);
});

test('a diagram reads at phone width, scrolling in its own box', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/blog/sample-new');
	const diagram = page.locator('.diagram');
	await expect(diagram.getByRole('img')).toHaveAccessibleName(/bus\.bus Una vez → Conexión 1/);

	const {
		scale,
		scrolls,
		page: overflow
	} = await diagram.evaluate((box) => ({
		scale: box.querySelector('svg')!.getScreenCTM()!.a,
		scrolls: box.scrollWidth > box.clientWidth,
		page: document.documentElement.scrollWidth - innerWidth
	}));
	expect(scale).toBeGreaterThan(0.99);
	expect(scrolls).toBe(true);
	expect(overflow).toBeLessThanOrEqual(0);
});

test('the bars of a chart keep their proportion at phone width', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 844 });
	await page.goto('/blog/sample-new');
	const bars = await page.locator('.chart dd').evaluateAll((all) =>
		all.map((dd) => ({
			value: parseFloat(dd.textContent!.replace(',', '.')),
			width: parseFloat(getComputedStyle(dd, '::before').width),
			overflow: dd.scrollWidth - dd.clientWidth
		}))
	);
	expect(bars).toHaveLength(4);
	const longest = bars[2]!;
	for (const { value, width, overflow } of bars) {
		expect(width / longest.width).toBeCloseTo(value / longest.value, 1);
		expect(overflow).toBeLessThanOrEqual(0);
	}
});

test('a margin note sits beside its paragraph where it fits, and under it where not', async ({
	page
}) => {
	await page.goto('/blog/sample-new');
	const call = page.locator('[role=doc-noteref]');
	const paragraph = page.locator('p', { has: call });
	const note = page.locator('[role=doc-footnote]');
	await expect(note).toHaveText(/^1 /);

	for (const [width, beside] of [
		[1920, true],
		[1440, true],
		[390, false]
	] as const) {
		await page.setViewportSize({ width, height: 844 });
		const [text, aside] = [(await paragraph.boundingBox())!, (await note.boundingBox())!];
		expect(aside.x >= text.x + text.width).toBe(beside);
		expect(aside.y >= text.y + text.height).toBe(!beside);
		expect(text.x).toBe((await page.locator('.post-body > ul').boundingBox())!.x);
	}
});

test('following a note in the reader keeps the one step back that closes it', async ({ page }) => {
	await page.goto('/');
	await page.locator('a[href="/blog/sample-new"]').first().click();
	const reader = page.getByRole('dialog');
	await reader.locator('[role=doc-noteref]').click();
	await expect(reader.locator('[role=doc-footnote]')).toBeFocused();
	await expect(page).toHaveURL('/blog/sample-new');
	await page.goBack();
	await expect(reader).toBeHidden();
	await expect(page).toHaveURL('/');
});

test('skills come from the content, featured projects lead the list', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('#skills li')).toHaveCount(6);
	await expect(page.locator('#skills li').first()).toContainText('Python');

	const names = (featured: boolean) =>
		content.projects
			.filter((project) => project.featured === featured)
			.map((project) => project.name);
	await expect(page.locator('#projects h3')).toHaveText([...names(true), ...names(false)]);
});

test('every published post has its own prerendered page, found by search engines', async ({
	page,
	request
}) => {
	test.skip(readable.length === 0, 'no post with a body written yet');

	for (const post of readable) {
		// What a crawler gets: the prerendered HTML, with no JavaScript run, once
		// per language.
		for (const [path, lang] of [
			[`/blog/${post.slug}`, 'es'],
			[`/en/blog/${post.slug}`, 'en']
		] as const) {
			const response = await request.get(path);
			expect(response.status()).toBe(200);
			const html = await response.text();
			expect(html).toContain(`<html lang="${lang}">`);
			expect(html).toContain(`>${post.title[lang]}</h1>`);
			expect(html).toContain(
				`<link rel="canonical" href="https://josezambudiobernabeu.com${path}"`
			);
			expect(html).toContain(
				`hreflang="en" href="https://josezambudiobernabeu.com/en/blog/${post.slug}"`
			);
			expect(html).toContain('<meta property="og:type" content="article"');
			expect(html).toContain('"@type":"BlogPosting"');
			expect(html).not.toContain('<meta name="robots" content="noindex"');

			// Its own share card, drawn at build time, in the page's language.
			const card = `https://josezambudiobernabeu.com${path}/og.png`;
			expect(html).toContain(`<meta property="og:image" content="${card}"`);
			const png = await request.get(`${path}/og.png`);
			expect(png.status()).toBe(200);
			expect(png.headers()['content-type']).toBe('image/png');
		}
	}

	// And in the browser, the language link moves between the two pages of the post.
	const post = readable[0]!;
	await page.goto(`/en/blog/${post.slug}`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(post.title.en);
	await page.getByRole('link', { name: 'Español', exact: true }).click();
	await expect(page).toHaveURL(new RegExp(`:\\d+/blog/${post.slug}$`));
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(post.title.es);
});

test('the sitemap lists the home page and every published post, in both languages', async ({
	request
}) => {
	const sitemap = await (await request.get('/sitemap.xml')).text();
	expect(sitemap).toContain('<loc>https://josezambudiobernabeu.com/</loc>');
	expect(sitemap).toContain('<loc>https://josezambudiobernabeu.com/en</loc>');
	expect(sitemap).toContain(
		'<xhtml:link rel="alternate" hreflang="en" href="https://josezambudiobernabeu.com/en"/>'
	);
	for (const post of readable) {
		expect(sitemap).toContain(`<loc>https://josezambudiobernabeu.com/blog/${post.slug}<`);
		expect(sitemap).toContain(`<loc>https://josezambudiobernabeu.com/en/blog/${post.slug}<`);
	}
	for (const post of drafts) expect(sitemap).not.toContain(`/blog/${post.slug}<`);
});

test('drafts are not on the built site at all', async ({ page, request }) => {
	test.skip(drafts.length === 0, 'no drafts in the snapshot');

	await page.goto('/');
	for (const post of drafts) {
		await expect(page.getByText(post.title.es, { exact: true })).toHaveCount(0);
		for (const path of [`/blog/${post.slug}`, `/en/blog/${post.slug}`])
			expect((await request.get(path)).status()).toBe(404);
	}
	if (published.length === 0) {
		await expect(page.locator('#blog')).toHaveCount(0);
		await expect(page.getByRole('navigation').getByRole('link', { name: 'Blog' })).toHaveCount(0);
	}
});

test('the blog has an RSS feed per language, advertised on every page', async ({
	page,
	request
}) => {
	await page.goto('/');
	const feeds = page.locator('link[rel=alternate][type="application/rss+xml"]');
	await expect(feeds).toHaveCount(2);
	await expect(feeds.first()).toHaveAttribute('href', 'https://josezambudiobernabeu.com/rss.xml');

	for (const [path, prefix, lang] of [
		['/rss.xml', '', 'es'],
		['/en/rss.xml', '/en', 'en']
	] as const) {
		const xml = await (await request.get(path)).text();
		expect(xml).toContain('<rss version="2.0"');
		expect(xml).toContain(`<language>${lang}</language>`);
		// Each feed links to the posts' pages in its own language.
		for (const post of readable)
			expect(xml).toContain(
				`<link>https://josezambudiobernabeu.com${prefix}/blog/${post.slug}</link>`
			);
		for (const post of drafts) expect(xml).not.toContain(`/blog/${post.slug}<`);
	}
});
