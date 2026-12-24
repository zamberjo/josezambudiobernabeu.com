import * as v from 'valibot';
import { LocalizedSchema, type Localized } from './i18n.ts';

/*
 * The page copy that is not a list: one value per section, stored as one row
 * per key in `site_sections`. `ui` holds the interface strings, so every
 * translation lives in the content store and none in the components.
 */

const Text = v.pipe(v.string(), v.nonEmpty());

const LinkSchema = v.strictObject({
	label: Text,
	href: v.pipe(v.string(), v.url())
});

/** Nav targets are the section ids the page renders, so they are fragments. */
const NavLinkSchema = v.strictObject({
	href: v.pipe(v.string(), v.regex(/^#[a-z0-9-]+$/, 'Must be an in-page #fragment')),
	label: LocalizedSchema
});

export const UI_KEYS = [
	'aboutTitle',
	'blogTitle',
	'experienceTitle',
	'skillsTitle',
	'educationTitle',
	'projectsTitle',
	'menu',
	'readBlog',
	'seeProjects',
	'draft',
	'minRead',
	'closePost',
	'backToBlog',
	'inThisPost',
	'contents',
	'show',
	'hide',
	'keepReading',
	'previousPost',
	'nextPost',
	'firstPost',
	'followRss',
	'share',
	'linkCopied',
	'since',
	'fromTo'
] as const;

export type UiKey = (typeof UI_KEYS)[number];

/**
 * Strings added after the content store was filled. A stored `ui` section
 * without them is still valid and gets these, so a new string never breaks a
 * build from the database; saving the section in the backoffice stores them.
 */
const UI_DEFAULTS = {
	menu: { es: 'Menú', en: 'Menu' },
	readBlog: { es: 'Leer el blog', en: 'Read the blog' },
	seeProjects: { es: 'Ver proyectos', en: 'See projects' },
	closePost: { es: 'Cerrar artículo', en: 'Close article' },
	contents: { es: 'Índice', en: 'Contents' },
	show: { es: 'Ver', en: 'Show' },
	hide: { es: 'Ocultar', en: 'Hide' },
	keepReading: { es: 'Seguir leyendo', en: 'Keep reading' },
	previousPost: { es: 'Artículo anterior', en: 'Previous article' },
	nextPost: { es: 'Artículo siguiente', en: 'Next article' },
	firstPost: {
		es: 'Es el primer artículo. El siguiente saldrá aquí y en el RSS.',
		en: 'This is the first article. The next one will show up here and in the RSS feed.'
	},
	followRss: { es: 'Suscribirse por RSS', en: 'Subscribe by RSS' },
	share: { es: 'Compartir', en: 'Share' },
	linkCopied: { es: 'Enlace copiado', en: 'Link copied' },
	since: { es: 'desde {from}', en: 'since {from}' },
	fromTo: { es: 'de {from} a {to}', en: '{from} to {to}' }
} satisfies Partial<Record<UiKey, Localized>>;

const uiEntry = (key: UiKey) =>
	key in UI_DEFAULTS
		? v.optional(LocalizedSchema, UI_DEFAULTS[key as keyof typeof UI_DEFAULTS])
		: LocalizedSchema;

const UiSchema = v.object(
	Object.fromEntries(UI_KEYS.map((key) => [key, uiEntry(key)])) as Record<
		UiKey,
		typeof LocalizedSchema
	>
);

/*
 * `v.object` rather than `v.strictObject` marks the sections that lost fields:
 * the stored rows still carry them, and they are dropped on reading instead of
 * failing the build. The next save in the backoffice clears them.
 */
export const siteSectionSchemas = {
	meta: v.strictObject({ description: LocalizedSchema }),
	social: v.strictObject({ links: v.array(LinkSchema) }),
	nav: v.strictObject({ links: v.array(NavLinkSchema) }),
	hero: v.object({
		/** The big words above the heading. The page alternates three. */
		names: v.optional(v.pipe(v.array(Text), v.minLength(1)), ['JZB', 'ZamBerJo', 'Zambu']),
		/** The page's heading: who this is and what they do. */
		headline: v.optional(LocalizedSchema, {
			es: 'Jose Zambudio, desarrollador senior de Odoo en Alcoi',
			en: 'Jose Zambudio, senior Odoo developer in Alcoi, Spain'
		}),
		tagline: LocalizedSchema
	}),
	about: v.object({ paragraphs: v.array(LocalizedSchema) }),
	/** Describes the blog in its RSS feeds. */
	blog: v.strictObject({ intro: LocalizedSchema }),
	education: v.strictObject({ degree: LocalizedSchema, school: Text }),
	quote: v.strictObject({ text: Text, author: Text }),
	footer: v.object({
		brand: Text,
		/** The site's name on the share cards. */
		site: Text,
		siteUrl: v.pipe(v.string(), v.url())
	}),
	ui: UiSchema
};

export type SiteSection = keyof typeof siteSectionSchemas;
export const SITE_SECTIONS = Object.keys(siteSectionSchemas) as SiteSection[];

export const SiteSchema = v.strictObject(siteSectionSchemas);

export type Site = v.InferOutput<typeof SiteSchema>;
export type Ui = Site['ui'];
export type NavLink = Site['nav']['links'][number];
