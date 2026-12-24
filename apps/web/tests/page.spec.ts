import { expect, test } from '@playwright/test';
import content from '../../../content/portfolio.json' with { type: 'json' };

/**
 * The page's own structure and behaviour: that every section is there, that the
 * language toggle drives the copy, and that the reader behaves like a dialog.
 * What the sections *say* is covered by content.spec.ts.
 */

test('the first screen says who this is and links to the networks', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(content.site.hero.headline.es);
	await expect(page.getByRole('link', { name: 'GitHub' }).first()).toHaveAttribute(
		'href',
		'https://github.com/zamberjo?tab=contributions&period=monthly'
	);
});

// Blog is left out here because it is optional; content.spec.ts covers both of
// its states.
test('every permanent section is on the page', async ({ page }) => {
	await page.goto('/');
	for (const id of ['sobre-mi', 'experiencia', 'skills', 'estudios', 'projects']) {
		await expect(page.locator(`#${id}`)).toBeVisible();
	}
});

// Each language is its own URL: Spanish at the root, English under /en.
test('the language link leads to the page in the other language', async ({ page }) => {
	await page.goto('/');
	const heading = page.locator('#sobre-mi').getByRole('heading', { level: 2 });
	await expect(heading).toHaveText('Sobre mí');
	await expect(page.locator('html')).toHaveAttribute('lang', 'es');

	await page.getByRole('link', { name: 'English', exact: true }).click();
	await expect(page).toHaveURL(/\/en$/);
	await expect(heading).toHaveText('About me');
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');

	await page.getByRole('link', { name: 'Español', exact: true }).click();
	await expect(page).toHaveURL(/:\d+\/$/);
	await expect(heading).toHaveText('Sobre mí');
});

test('each language is prerendered, so a crawler reads it without running scripts', async ({
	request
}) => {
	const es = await (await request.get('/')).text();
	expect(es).toContain('<html lang="es">');
	expect(es).toContain('Sobre mí');

	const en = await (await request.get('/en')).text();
	expect(en).toContain('<html lang="en">');
	expect(en).toContain('About me');
	expect(en).toContain('<link rel="canonical" href="https://josezambudiobernabeu.com/en"');

	// Both point at each other, and Spanish is the default for everyone else.
	for (const html of [es, en]) {
		expect(html).toContain('hreflang="es" href="https://josezambudiobernabeu.com/"');
		expect(html).toContain('hreflang="en" href="https://josezambudiobernabeu.com/en"');
		expect(html).toContain('hreflang="x-default" href="https://josezambudiobernabeu.com/"');
	}
});

test('the language chosen with the toggle is kept on the next visit', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'English', exact: true }).click();
	await expect(page).toHaveURL(/\/en$/);

	await page.goto('/');
	await expect(page).toHaveURL(/\/en$/);
	await expect(page.locator('#sobre-mi h2')).toHaveText('About me');
});

test('the blog reader opens at the post URL and closes with Escape or Back', async ({ page }) => {
	test.skip(
		!(content.posts as { status: string }[]).some((post) => post.status === 'published'),
		'no published post, so there is no reader to open'
	);

	await page.goto('/en');

	const reader = page.getByRole('dialog');
	await expect(reader).toBeHidden();

	// Opening moves the address bar to the post's own page, without leaving home.
	await page.locator('#blog .featured').getByRole('link').click();
	await expect(reader).toBeVisible();
	await expect(page).toHaveURL(/\/en\/blog\/[a-z0-9-]+$/);

	await page.keyboard.press('Escape');
	await expect(reader).toBeHidden();
	await expect(page).toHaveURL(/\/en$/);

	// The browser's Back button closes it too.
	await page.locator('#blog .featured').getByRole('link').click();
	await expect(reader).toBeVisible();
	await page.goBack();
	await expect(reader).toBeHidden();
});

test('an article is shared with the system menu, or by copying its link', async ({ page }) => {
	const post = (content.posts as { slug: string; status: string }[]).find(
		(candidate) => candidate.status === 'published'
	);
	test.skip(!post, 'no published post to share');

	// What the browser offers varies by system, so both cases are staged.
	await page.addInitScript(() => {
		const sent: string[] = [];
		Object.assign(window, { sent });
		const canShare = () => !location.search.includes('copy');
		const share = async ({ url }: ShareData) => void sent.push(`menu ${url}`);
		const writeText = async (text: string) => void sent.push(`copy ${text}`);
		Object.defineProperties(navigator, {
			canShare: { value: canShare },
			share: { value: share },
			clipboard: { value: { writeText } }
		});
	});
	const sent = () => page.evaluate(() => (window as unknown as { sent: string[] }).sent);
	const path = `/en/blog/${post!.slug}`;

	await page.goto(path);
	await page.getByRole('button', { name: 'Share' }).click();
	await expect.poll(sent).toEqual([expect.stringMatching(new RegExp(`^menu http.*${path}$`))]);

	await page.goto(`${path}?copy`);
	const width = (await page.locator('.share').boundingBox())!.width;
	await page.getByRole('button', { name: 'Share' }).click();
	await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
	expect(await sent()).toEqual([expect.stringMatching(new RegExp(`^copy http.*${path}$`))]);
	expect((await page.locator('.share').boundingBox())!.width).toBe(width);
});

test('on a phone the sections open from the menu button', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const link = page.getByRole('navigation').getByRole('link', { name: 'Experiencia' });
	await expect(link).toBeHidden();

	await page.getByRole('button', { name: 'Menú' }).click();
	await expect(link).toBeVisible();
	await link.click();
	await expect(link).toBeHidden();
	await expect(page).toHaveURL(/#experiencia$/);
	await expect(page.locator('#experiencia')).toBeInViewport();

	// The menu marks where the page is.
	await page.getByRole('button', { name: 'Menú' }).click();
	await expect(link).toHaveAttribute('aria-current', 'true');
});

test('the first Tab stop skips the bar, on every page', async ({ page }) => {
	for (const [path, name] of [
		['/', 'Saltar al contenido'],
		['/en', 'Skip to content'],
		['/no-existe', 'Saltar al contenido'],
		['/en/nope', 'Skip to content']
	] as const) {
		await page.goto(path);
		await page.waitForLoadState('networkidle');
		const skip = page.getByRole('link', { name });
		await expect(skip).not.toBeInViewport();
		await page.keyboard.press('Tab');
		await expect(skip).toBeFocused();
		await expect(skip).toBeInViewport();
		await page.keyboard.press('Enter');
		await expect(page.locator('main')).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.locator('main :focus')).toBeVisible();
	}
});

test('every Tab stop is marked and never under the bar', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	for (const width of [390, 1440]) {
		await page.setViewportSize({ width, height: 600 });
		await page.goto('/');
		const stops = await page.locator('main :is(a, button, [tabindex="0"])').count();
		await page.locator('main').focus();
		// Forwards and then back: going up is when a stop can land under the bar.
		for (const [key, presses] of [
			['Tab', stops],
			['Shift+Tab', stops - 1]
		] as const) {
			for (let press = 0; press < presses; press++) {
				await page.keyboard.press(key);
				const { name, marked, top } = await page.evaluate(() => {
					const focused = document.activeElement!;
					const box = focused.closest('.row') ?? focused;
					return {
						name: focused.textContent,
						marked: [focused, box].some((el) => parseFloat(getComputedStyle(el).outlineWidth) >= 3),
						top: focused.getBoundingClientRect().top - document.querySelector('.bar')!.clientHeight
					};
				});
				expect(marked, `${name} has a focus ring`).toBe(true);
				expect(top, `${name} clears the bar`).toBeGreaterThanOrEqual(0);
			}
		}
	}
});

test('with reduced motion the page is complete and still', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
	await expect(page.locator('.names > :first-child')).toHaveCSS('opacity', '1');
	await expect(page.locator('#estudios .content')).toHaveCSS('opacity', '1');
});

test('every section has arrived once it is read', async ({ page }) => {
	await page.goto('/');
	for (const id of ['sobre-mi', 'projects', 'experiencia', 'skills', 'estudios']) {
		// The end of the page is the tight case: the last section cannot scroll any higher.
		await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
		await expect(page.locator(`#${id} > .content`)).toHaveCSS('opacity', '1');
	}
});

test('nothing overflows sideways, at any width', async ({ page }) => {
	// In their final place: on their way in, sections start off to one side.
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	for (const width of [320, 390, 768, 959, 960, 1440, 1920, 2560]) {
		await page.setViewportSize({ width, height: 800 });
		const cut = await page.evaluate(() =>
			[...document.querySelectorAll('.site *')]
				.filter((el) => el.checkVisibility() && !el.closest('[aria-hidden=true]'))
				.filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
				.map((el) => el.outerHTML.slice(0, 80))
		);
		expect(cut, `at ${width}px`).toEqual([]);
	}
});

test('an unknown address gets a page that leads somewhere', async ({ page }) => {
	await page.goto('/404.html');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe');
	await page.getByRole('link', { name: 'Side Projects' }).click();
	await expect(page.locator('#projects')).toBeInViewport();
});

test('the home page carries its canonical URL and social card', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
		'href',
		'https://josezambudiobernabeu.com/'
	);
	await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
	// A link shared on LinkedIn or Slack shows the default card, as a large image.
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		'content',
		'https://josezambudiobernabeu.com/assets/og.png'
	);
	await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
		'content',
		'summary_large_image'
	);
	const card = await page.request.get('/assets/og.png');
	expect(card.headers()['content-type']).toBe('image/png');
});

test('robots.txt keeps AI training crawlers out and lets search in', async ({ request }) => {
	const robots = await (await request.get('/robots.txt')).text();
	const groups = robots.split(/\n\s*\n/).filter((group) => /^User-agent:/m.test(group));
	const groupOf = (agent: string) =>
		groups.find((group) => new RegExp(`^User-agent: ${agent}$`, 'm').test(group));

	for (const agent of ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot'])
		expect(groupOf(agent)).toMatch(/^Disallow: \/$/m);
	// Search crawlers have no group of their own, so they follow `*`.
	for (const agent of ['Googlebot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'])
		expect(groupOf(agent)).toBeUndefined();
	expect(groupOf('\\*')).toMatch(/^Allow: \/$/m);
	expect(groupOf('\\*')).toMatch(/^Content-Signal: search=yes, ai-input=yes, ai-train=no$/m);
	expect(robots).toContain('Sitemap: https://josezambudiobernabeu.com/sitemap.xml');
});

test('the content security policy blocks nothing the site needs', async ({ page }) => {
	// Collected from the first script on, so a blocked bootstrap is caught too.
	await page.addInitScript(() => {
		const seen: string[] = [];
		Object.assign(window, { cspViolations: seen });
		document.addEventListener('securitypolicyviolation', (event) =>
			seen.push(`${event.effectiveDirective} ${event.blockedURI}`)
		);
	});
	const violations = () =>
		page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);

	await page.goto('/');
	await expect(page.locator('meta[http-equiv="content-security-policy"]')).toHaveCount(1);
	await page.waitForLoadState('networkidle');
	expect(await violations()).toEqual([]);

	// A client-side navigation fetches page data and fonts under the same policy.
	await page.getByRole('link', { name: 'English', exact: true }).click();
	await expect(page).toHaveURL(/\/en$/);
	await page.waitForLoadState('networkidle');
	expect(await violations()).toEqual([]);
});
