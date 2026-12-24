import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';
import content from './tests/content.ts';

const ci = !!process.env.CI;
const port = Number(process.env.PLAYWRIGHT_PORT ?? 3000);

const cache = join(import.meta.dirname, 'node_modules/.cache');
const contentFile = join(cache, 'test-content.json');
mkdirSync(cache, { recursive: true });
writeFileSync(contentFile, JSON.stringify(content));

export default defineConfig({
	testDir: './tests',
	// CI must not pass by accident: a forgotten test.only fails the run.
	forbidOnly: ci,
	// In CI, a line per test in the job log and annotations on the PR, plus
	// the HTML report the workflow uploads when something fails, with only the
	// failed and flaky tests in it.
	reporter: ci ? [['github'], ['list'], ['html', { open: 'never', onlyFailures: true }]] : 'list',
	use: {
		// The trace of a failed test is in the HTML report: DOM, network and console.
		trace: ci ? 'retain-on-failure' : 'off'
	},
	webServer: {
		// The repo is pnpm-only (there is no npm lockfile), so the specs build and
		// serve through pnpm too. They run against the production build, never the
		// dev server, because the site is prerendered.
		command: `pnpm run build && pnpm run preview --port ${port} --strictPort`,
		port,
		reuseExistingServer: !ci,
		// Always the committed snapshot plus the sample posts, whatever source the
		// surrounding build uses.
		env: { CONTENT_SOURCE: 'json', CONTENT_FILE: contentFile }
	}
});
