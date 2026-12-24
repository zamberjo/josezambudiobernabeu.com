import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function violations(page: Page) {
	const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
	return violations.map(({ id, nodes }) => ({ id, where: nodes.map((node) => node.target) }));
}

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const width of [390, 1440]) {
	test.describe(`at ${width} px`, () => {
		test.use({ viewport: { width, height: 900 } });

		for (const path of ['/', '/en', '/blog/sample-new', '/en/blog/sample-old', '/no-existe'])
			test(`${path} has no accessibility violations`, async ({ page }) => {
				await page.goto(path);
				expect(await violations(page)).toEqual([]);
			});

		test('the reader has no accessibility violations', async ({ page }) => {
			await page.goto('/');
			await page.locator('#blog .featured').getByRole('link').click();
			await expect(page.getByRole('dialog')).toBeVisible();
			expect(await violations(page)).toEqual([]);
		});
	});
}

test('the open menu has no accessibility violations', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await page.getByRole('button', { name: 'Menú' }).click();
	expect(await violations(page)).toEqual([]);
});
