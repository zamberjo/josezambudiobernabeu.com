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
	'portraitPlaceholder',
	'latestPost',
	'read',
	'draft',
	'minRead',
	'postImage',
	'latestPostImage',
	'coverImage',
	'backToBlog',
	'inThisPost',
	'sections',
	'menu',
	'keepReading',
	'previousPost',
	'nextPost',
	'firstPost',
	'firstPostNote',
	'followRss'
] as const;

export type UiKey = (typeof UI_KEYS)[number];

/**
 * Strings added after the content store was filled. A stored `ui` section
 * without them is still valid and gets these, so a new string never breaks a
 * build from the database; saving the section in the backoffice stores them.
 */
const UI_DEFAULTS = {
	sections: { es: 'secciones', en: 'sections' },
	menu: { es: 'Menú', en: 'Menu' },
	keepReading: { es: 'Seguir leyendo', en: 'Keep reading' },
	previousPost: { es: 'Anterior', en: 'Previous' },
	nextPost: { es: 'Siguiente', en: 'Next' },
	firstPost: { es: 'Es el primer artículo del blog', en: 'This is the first post on the blog' },
	firstPostNote: {
		es: 'Cuando salga el siguiente, aparecerá aquí y en el RSS.',
		en: 'When the next one is out, it will show up here and in the RSS feed.'
	},
	followRss: { es: 'Seguir por RSS', en: 'Follow by RSS' }
} satisfies Partial<Record<UiKey, Localized>>;

const uiEntry = (key: UiKey) =>
	key in UI_DEFAULTS
		? v.optional(LocalizedSchema, UI_DEFAULTS[key as keyof typeof UI_DEFAULTS])
		: LocalizedSchema;

const UiSchema = v.strictObject(
	Object.fromEntries(UI_KEYS.map((key) => [key, uiEntry(key)])) as Record<
		UiKey,
		typeof LocalizedSchema
	>
);

export const siteSectionSchemas = {
	meta: v.strictObject({ description: LocalizedSchema }),
	social: v.strictObject({ links: v.array(LinkSchema) }),
	nav: v.strictObject({ links: v.array(NavLinkSchema) }),
	hero: v.strictObject({
		/** Cycled through in place by the display heading. */
		names: v.pipe(v.array(Text), v.minLength(1)),
		kicker: LocalizedSchema,
		tagline: LocalizedSchema
	}),
	about: v.strictObject({
		path: Text,
		command: Text,
		paragraphs: v.array(LocalizedSchema),
		degree: LocalizedSchema
	}),
	blog: v.strictObject({ intro: LocalizedSchema }),
	education: v.strictObject({ degree: LocalizedSchema, school: Text }),
	quote: v.strictObject({ text: Text, author: Text }),
	footer: v.strictObject({
		brand: Text,
		blurb: LocalizedSchema,
		blogLink: LocalizedSchema,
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
