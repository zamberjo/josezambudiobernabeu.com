import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	// The composition root reads CONTENT_SOURCE and the Supabase settings from
	// process.env at prerender time; this lets them live in apps/web/.env too.
	// Variables already set in the shell win.
	for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
		process.env[key] ??= value;
	}

	return {
		plugins: [
			tailwindcss(),
			sveltekit({
				preprocess: vitePreprocess(),
				// Every route is prerendered. The fallback is only the 404 page: Firebase
				// serves it, with a 404 status, for any path that is not a built file.
				adapter: adapter({ fallback: '404.html' }),
				prerender: {
					// Nothing links to the sitemap or the feeds, so the crawler is told.
					entries: ['*', '/sitemap.xml', '/rss.xml', '/en/rss.xml'],
					// With no readable posts, the post routes (the page and its share card)
					// have nothing to build, which is fine; any other prerenderable route
					// left unbuilt is still an error.
					handleUnseenRoutes: ({ routes, message }) => {
						const postRoutes = ['/[[lang=lang]]/blog/[slug]', '/[[lang=lang]]/blog/[slug]/og.png'];
						if (routes.some((route) => !postRoutes.includes(route))) throw new Error(message);
					}
				},
				// Content Security Policy, as a <meta> in every prerendered page. SvelteKit
				// hashes its own inline bootstrap script into script-src, so no other
				// inline script can run. firebase.json sends a header policy as well,
				// with what a <meta> cannot carry (frame-ancestors); a page must satisfy
				// both. See "Security headers" in the README.
				csp: {
					mode: 'hash',
					directives: {
						'default-src': ['self'],
						'script-src': ['self'],
						// Style attributes (Svelte's style: directives, app.html) cannot be hashed.
						'style-src': ['self', 'unsafe-inline'],
						// Article images and covers may live in Supabase Storage or elsewhere.
						'img-src': ['self', 'data:', 'https:'],
						'font-src': ['self'],
						'connect-src': ['self'],
						'manifest-src': ['self'],
						'object-src': ['none'],
						'base-uri': ['self'],
						'form-action': ['self'],
						'upgrade-insecure-requests': true
					}
				}
			})
		],
		// Native modules, used while prerendering to draw the share cards: Node
		// loads them at run time, as they cannot be bundled.
		ssr: { external: ['@resvg/resvg-js', 'sharp'] }
	};
});
