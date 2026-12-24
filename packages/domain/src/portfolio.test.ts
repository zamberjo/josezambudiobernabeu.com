import { describe, expect, it } from 'vitest';
import snapshot from '../../../content/portfolio.json' with { type: 'json' };
import { parsePortfolio, type Portfolio } from './portfolio.ts';
import { entitySchemas, type Post } from './entities.ts';
import { parseWith } from './portfolio.ts';
import {
	featuredPost,
	isReadable,
	neighboursOf,
	placeAndTime,
	readingMinutes,
	SECTIONS,
	toPortfolioView,
	type ArticleRenderer
} from './view.ts';
import { hasText } from './entities.ts';

const L = (text: string) => ({ es: text, en: text });

const post = (overrides: Partial<Post> = {}): Post => ({
	slug: 'a-post',
	status: 'published',
	date: '2026-01-01',
	cover: null,
	tags: [],
	title: L('Title'),
	excerpt: L('Excerpt'),
	body: L('<p>Body</p>'),
	...overrides
});

const parsePost = parseWith(entitySchemas.posts);

/** Stands in for the HTML adapter: marks what it was given so the test can see it ran. */
const render: ArticleRenderer = (html) => ({
	lead: '',
	html: `[${html}]`,
	outline: [],
	words: 1
});

const valid = (): Portfolio => {
	const result = parsePortfolio(snapshot);
	if (!result.ok) throw new Error('the committed snapshot must be valid');
	return result.value;
};

describe('the content snapshot', () => {
	it('parses', () => {
		expect(parsePortfolio(snapshot).ok).toBe(true);
	});

	it('rejects a translation missing a language, naming the field', () => {
		const broken = structuredClone(snapshot) as { skills: { detail: object }[] };
		broken.skills[0]!.detail = { es: 'solo español' };
		const result = parsePortfolio(broken);
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error.issues[0]?.path).toBe('skills.0.detail.en');
	});

	it('fills interface strings the store does not have yet, and only those', () => {
		const older = structuredClone(snapshot) as { site: { ui: Record<string, unknown> } };
		delete older.site.ui.keepReading;
		const result = parsePortfolio(older);
		expect(result.ok && result.value.site.ui.keepReading.es).toBe('Seguir leyendo');

		delete older.site.ui.draft;
		expect(parsePortfolio(older).ok).toBe(false);
	});

	it('rejects duplicate natural keys', () => {
		const portfolio = valid();
		const result = parsePortfolio({
			...portfolio,
			skills: [...portfolio.skills, portfolio.skills[0]]
		});
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error.issues[0]?.message).toContain('skills.Python');
	});
});

describe('post rules', () => {
	it('a published post needs a date and a body', () => {
		const result = parsePost(post({ date: null, body: L('<p></p>') }));
		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error.issues.map((issue) => issue.path).sort()).toEqual(['body', 'date']);
	});

	it('a draft needs none of them', () => {
		expect(parsePost(post({ status: 'draft', date: null, body: L('') })).ok).toBe(true);
	});

	it('needs the body in every language to publish', () => {
		const result = parsePost(post({ body: { es: '<p>Hola</p>', en: '<p><br></p>' } }));
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error.issues[0]?.path).toBe('body');
	});

	it('rejects a body that is not one HTML string per language', () => {
		expect(parsePost(post({ body: [{ type: 'paragraph' }] as never })).ok).toBe(false);
	});
});

describe('read model', () => {
	it('features the newest published post', () => {
		const posts = [
			post({ slug: 'old', date: '2025-01-01' }),
			post({ slug: 'new', date: '2026-05-01' }),
			post({ slug: 'draft', status: 'draft', date: '2027-01-01' })
		];
		expect(featuredPost(posts)?.slug).toBe('new');
	});

	it('derives reading time from the word count, never under a minute', () => {
		expect(readingMinutes(0)).toBe(1);
		expect(readingMinutes(1100)).toBe(5);
		expect(readingMinutes(1400)).toBe(6);
	});

	it('tells an empty editor from an article', () => {
		expect(hasText('<p></p><p>&nbsp;</p><br>')).toBe(false);
		expect(hasText('<p>Hola</p>')).toBe(true);
		expect(hasText('<figure><img src="/a.png"></figure>')).toBe(true);
		expect(isReadable(post({ body: L('<p></p>') }))).toBe(false);
	});

	it('renders every language of every post through the injected renderer', () => {
		const view = toPortfolioView({ ...valid(), posts: [post()] }, render);
		expect(view.blog?.featured?.article.en).toEqual({
			lead: '',
			html: '[<p>Body</p>]',
			outline: [],
			words: 1,
			minutes: 1
		});
	});

	it('lists the other posts newest first, with undated drafts ahead', () => {
		const posts = [
			post({ slug: 'first', date: '2026-01-01' }),
			post({ slug: 'third', date: '2026-03-01' }),
			post({ slug: 'second', date: '2026-02-01' }),
			post({ slug: 'draft', status: 'draft', date: null })
		];
		const view = toPortfolioView({ ...valid(), posts }, render, { drafts: true });
		expect(view.blog?.featured?.slug).toBe('third');
		expect(view.blog?.others.map((p) => p.slug)).toEqual(['draft', 'second', 'first']);
	});

	it('links each post to the one before and the one after it', () => {
		const posts = [
			post({ slug: 'second', date: '2026-02-01' }),
			post({ slug: 'first', date: '2026-01-01' }),
			post({ slug: 'third', date: '2026-03-01' })
		];
		const blog = toPortfolioView({ ...valid(), posts }, render).blog!;
		const slugs = (slug: string) => {
			const { previous, next } = neighboursOf(blog, slug);
			return [previous?.slug, next?.slug];
		};
		expect(slugs('first')).toEqual([undefined, 'second']);
		expect(slugs('second')).toEqual(['first', 'third']);
		expect(slugs('third')).toEqual(['second', undefined]);
	});

	it('gives a lone post, or an unknown one, no neighbours', () => {
		const blog = toPortfolioView({ ...valid(), posts: [post()] }, render).blog!;
		for (const slug of ['a-post', 'nope'])
			expect(neighboursOf(blog, slug)).toEqual({ previous: undefined, next: undefined });
	});

	it('reads sections stored with fields the page no longer uses, and drops them', () => {
		const stored = structuredClone(snapshot) as { site: { hero: Record<string, unknown> } };
		stored.site.hero.kicker = L('Developer');
		const result = parsePortfolio(stored);
		expect(result.ok && 'kicker' in result.value.site.hero).toBe(false);
	});

	it('orders the nav like the page, whatever order the links are stored in', () => {
		const portfolio = valid();
		portfolio.site.nav.links.reverse();
		const view = toPortfolioView({ ...portfolio, posts: [post()] }, render);
		expect(view.nav.map((link) => link.href)).toEqual(SECTIONS.map((id) => `#${id}`));
	});

	it('drops the blog and its nav link when there are no posts', () => {
		const view = toPortfolioView({ ...valid(), posts: [] }, render);
		expect(view.blog).toBeNull();
		expect(view.nav.some((link) => link.href === '#blog')).toBe(false);
	});

	it('keeps the blog when there are posts', () => {
		const view = toPortfolioView({ ...valid(), posts: [post()] }, render);
		expect(view.blog?.featured?.slug).toBe('a-post');
	});

	it('leaves drafts out of the published site', () => {
		const posts = [post(), post({ slug: 'draft', status: 'draft' })];
		const view = toPortfolioView({ ...valid(), posts }, render);
		expect([view.blog?.featured, ...(view.blog?.others ?? [])].map((p) => p?.slug)).toEqual([
			'a-post'
		]);
	});

	it('drops the blog and its nav link when every post is a draft', () => {
		const posts = [post({ slug: 'draft', status: 'draft' })];
		const view = toPortfolioView({ ...valid(), posts }, render);
		expect(view.blog).toBeNull();
		expect(view.nav.some((link) => link.href === '#blog')).toBe(false);
	});

	it('shows drafts when previewing', () => {
		const posts = [post({ slug: 'draft', status: 'draft' })];
		const view = toPortfolioView({ ...valid(), posts }, render, { drafts: true });
		expect(view.blog?.others.map((p) => p.slug)).toEqual(['draft']);
		expect(view.nav.some((link) => link.href === '#blog')).toBe(true);
	});

	it('floats featured projects to the front, keeping order', () => {
		const names = toPortfolioView(valid(), render).projects.map((project) => project.featured);
		expect(names).toEqual(names.toSorted((a, b) => Number(b) - Number(a)));
	});
});

describe('placeAndTime', () => {
	it('leaves out what is not known', () => {
		expect(placeAndTime('Heligrafics', 'desde 2018')).toBe('Heligrafics, desde 2018');
		expect(placeAndTime(null, 'desde 2018')).toBe('Desde 2018');
		expect(placeAndTime('Heligrafics', null)).toBe('Heligrafics');
		expect(placeAndTime(null, null)).toBe('');
	});
});

describe('experience', () => {
	const job = {
		...valid().experience[0]!,
		from: 2018,
		to: null as number | null
	};
	const parse = parseWith(entitySchemas.experience);

	it('needs a first year, not after the last one', () => {
		expect(parse(job).ok).toBe(true);
		expect(parse({ ...job, to: 2018 }).ok).toBe(true);
		expect(parse({ ...job, to: 2017 }).ok).toBe(false);
		expect(parse({ ...job, from: null, to: 2020 }).ok).toBe(false);
	});
});
