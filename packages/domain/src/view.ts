import { hasText, type Post, type Project } from './entities.ts';
import { LOCALES, type Lang } from './i18n.ts';
import type { Portfolio } from './portfolio.ts';
import type { NavLink, Site } from './site.ts';

/*
 * Pure selectors from the stored aggregate to what the page renders. They
 * decide ordering, what is featured and whether there is a blog; the components only
 * lay the result out.
 */

/** Section ids in page order, which the nav follows. Blog is the only optional one. */
export const SECTIONS = [
	'sobre-mi',
	'blog',
	'projects',
	'experiencia',
	'skills',
	'estudios'
] as const;

/** Where a link's section falls on the page; links to anything else go last. */
const pagePosition = ({ href }: NavLink): number => {
	const at = (SECTIONS as readonly string[]).indexOf(href.slice(1));
	return at === -1 ? SECTIONS.length : at;
};

/** Featured projects first, each group keeping its stored order. */
export const orderProjects = (projects: readonly Project[]): Project[] => [
	...projects.filter((project) => project.featured),
	...projects.filter((project) => !project.featured)
];

/** Newest published post; it gets the wide card at the top of the section. */
export const featuredPost = <P extends Pick<Post, 'status' | 'date'>>(
	posts: readonly P[]
): P | undefined =>
	posts
		.filter((post) => post.status === 'published')
		.toSorted((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))[0];

/**
 * Newest first. A post without a date is a draft still to come, so it counts
 * as newer than any published one; ties keep the later stored one first.
 */
export const newestFirst = <P extends Pick<Post, 'date'>>(posts: readonly P[]): P[] =>
	posts.toReversed().toSorted((a, b) => (b.date ?? '9999').localeCompare(a.date ?? '9999'));

/** A post only opens the reader once it actually has a body written. */
export const isReadable = (post: Post): boolean => LOCALES.some((lang) => hasText(post.body[lang]));

export type OutlineEntry = { id: string; text: string };

/**
 * An article body made safe to inject, with its headings indexed for the side
 * nav and its words counted (the renderer has the parser, so it counts).
 */
export type RenderedArticle = {
	/** The opening paragraph or quote, set apart as the lede; empty if it opens with anything else. */
	lead: string;
	/** Everything after the lede. */
	html: string;
	outline: OutlineEntry[];
	words: number;
};

/** A rendered article plus what the page derives from it. */
export type ArticleView = RenderedArticle & { minutes: number };

/** Silent reading speed for the "6 min de lectura" label; a common estimate for ES and EN prose. */
export const WORDS_PER_MINUTE = 220;

/** Reading time in whole minutes, never under one. Derived per language: translations differ. */
export const readingMinutes = (words: number): number =>
	Math.max(1, Math.round(words / WORDS_PER_MINUTE));

/**
 * Turns stored HTML into a `RenderedArticle`. Injected rather than imported:
 * sanitising HTML needs a parser, which belongs in an adapter, and this module
 * stays pure.
 */
export type ArticleRenderer = (html: string) => RenderedArticle;

/**
 * A post as the page renders it: both languages already rendered at build
 * time. The stored `body` is left out on purpose, so unsanitised HTML never
 * reaches the page, not even inside its serialised data.
 */
export type PostView = Omit<Post, 'body'> & {
	article: Record<Lang, ArticleView>;
	/** Whether it opens the reader; see `isReadable`. */
	readable: boolean;
};

const renderPost =
	(render: ArticleRenderer) =>
	({ body, ...post }: Post): PostView => ({
		...post,
		article: Object.fromEntries(
			LOCALES.map((lang) => {
				const rendered = render(body[lang]);
				return [lang, { ...rendered, minutes: readingMinutes(rendered.words) }];
			})
		) as Record<Lang, ArticleView>,
		readable: isReadable({ ...post, body })
	});

export type BlogView = { featured: PostView | undefined; others: PostView[] };

export type PortfolioView = {
	site: Site;
	/** Links to the sections that render, in page order: no visible posts, no Blog entry. */
	nav: NavLink[];
	/** `null` when no post is visible: the whole section, its nav entry and the RSS link go. */
	blog: BlogView | null;
	experience: Portfolio['experience'];
	skills: Portfolio['skills'];
	projects: Project[];
};

/**
 * Drafts are left out unless asked for. The published site only shows what has
 * been published; a dev server previewing the content shows drafts too, so
 * they can be read before publishing.
 */
export type ViewOptions = { drafts?: boolean };

/**
 * With no visible posts the section has nothing to say, so the page drops it:
 * a portfolio is better off without a blog than with an empty one.
 */
export const toPortfolioView = (
	portfolio: Portfolio,
	render: ArticleRenderer,
	{ drafts = false }: ViewOptions = {}
): PortfolioView => {
	const visible = portfolio.posts.filter((post) => drafts || post.status === 'published');
	const hasPosts = visible.length > 0;
	const posts = visible.map(renderPost(render));
	const featured = featuredPost(posts);

	return {
		site: portfolio.site,
		nav: portfolio.site.nav.links
			.filter((link) => link.href !== '#blog' || hasPosts)
			.toSorted((a, b) => pagePosition(a) - pagePosition(b)),
		blog: hasPosts
			? { featured, others: newestFirst(posts.filter((post) => post !== featured)) }
			: null,
		experience: portfolio.experience,
		skills: portfolio.skills,
		projects: orderProjects(portfolio.projects)
	};
};

/**
 * Every post in the view with a page of its own at /blog/<slug>: the readable
 * ones. Drafts only reach the view in a preview, and even there their page is
 * kept out of search engines; see `isIndexable`.
 */
export const postPages = (view: PortfolioView): PostView[] =>
	view.blog
		? [view.blog.featured, ...view.blog.others].filter(
				(post): post is PostView => post !== undefined && post.readable
			)
		: [];

export type Neighbours = { previous: PostView | undefined; next: PostView | undefined };

/** The posts published just before and just after this one, to keep reading from its foot. */
export const neighboursOf = (view: BlogView, slug: string): Neighbours => {
	const posts = newestFirst(
		[...view.others, ...(view.featured ? [view.featured] : [])].filter((post) => post.readable)
	);
	const at = posts.findIndex((post) => post.slug === slug);
	return at === -1
		? { previous: undefined, next: undefined }
		: { previous: posts[at + 1], next: posts[at - 1] };
};

/** "Heligrafics, desde 2018", without whichever part is not known; empty if neither is. */
export const placeAndTime = (place: string | null, time: string | null): string => {
	const text = [place, time].filter(Boolean).join(', ');
	return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Only published posts are meant to be found. */
export const isIndexable = (post: Pick<Post, 'status'>): boolean => post.status === 'published';
