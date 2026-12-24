import {
	POST_STATUSES,
	UI_KEYS,
	type CollectionName,
	type Entities,
	type Localized,
	type Site,
	type SiteSection
} from '@jzb/domain';

/*
 * Forms are data: one descriptor list per collection and per site section.
 * EntityForm renders each descriptor with Field.svelte. Adding a field is a
 * line here; a new field kind is a new union member plus one branch in
 * Field.svelte.
 */

export type Field<K extends string = string> =
	| { kind: 'text'; key: K; label: string; nullable?: boolean; hint?: string }
	| { kind: 'code'; key: K; label: string }
	| { kind: 'number'; key: K; label: string; min?: number; max?: number; nullable?: boolean }
	| { kind: 'boolean'; key: K; label: string }
	| { kind: 'select'; key: K; label: string; options: readonly string[] }
	| { kind: 'date'; key: K; label: string }
	| { kind: 'localized'; key: K; label: string; multiline?: boolean }
	| { kind: 'strings'; key: K; label: string; hint?: string }
	| { kind: 'localizedList'; key: K; label: string }
	| { kind: 'links'; key: K; label: string; localized: boolean }
	| { kind: 'richText'; key: K; label: string }
	| { kind: 'image'; key: K; label: string };

export type FieldKind = Field['kind'];

type FieldsFor<T> = Field<Extract<keyof T, string>>[];

export const collectionLabels: Record<CollectionName, string> = {
	posts: 'Blog',
	projects: 'Proyectos',
	skills: 'Skills',
	experience: 'Experiencia'
};

export const sectionLabels: Record<SiteSection, string> = {
	meta: 'Meta (SEO)',
	social: 'Redes sociales',
	nav: 'Navegación',
	hero: 'Primera pantalla',
	about: 'Sobre mí',
	blog: 'Blog (RSS)',
	education: 'Estudios',
	quote: 'Cita',
	footer: 'Footer',
	ui: 'Textos de interfaz'
};

export const collectionFields: { [K in CollectionName]: FieldsFor<Entities[K]> } = {
	posts: [
		{ kind: 'text', key: 'slug', label: 'Slug', hint: 'minúsculas-con-guiones' },
		{ kind: 'select', key: 'status', label: 'Estado', options: POST_STATUSES },
		{ kind: 'date', key: 'date', label: 'Fecha' },
		{ kind: 'image', key: 'cover', label: 'Portada' },
		{ kind: 'strings', key: 'tags', label: 'Etiquetas', hint: 'Una por línea' },
		{ kind: 'localized', key: 'title', label: 'Título' },
		{ kind: 'localized', key: 'excerpt', label: 'Extracto', multiline: true },
		{ kind: 'richText', key: 'body', label: 'Cuerpo' }
	],
	projects: [
		{ kind: 'text', key: 'name', label: 'Nombre' },
		{ kind: 'boolean', key: 'featured', label: 'Destacado' },
		{ kind: 'text', key: 'projectUrl', label: 'Repositorio' },
		{ kind: 'text', key: 'productionUrl', label: 'Producción', nullable: true },
		{ kind: 'strings', key: 'technologies', label: 'Tecnologías', hint: 'Una por línea' },
		{ kind: 'localized', key: 'description', label: 'Descripción', multiline: true }
	],
	skills: [
		{ kind: 'text', key: 'name', label: 'Nombre' },
		{ kind: 'localized', key: 'detail', label: 'Detalle' },
		{ kind: 'number', key: 'since', label: 'Desde (año)', min: 1980, max: 2100, nullable: true },
		{ kind: 'text', key: 'project', label: 'Dónde se usó', nullable: true }
	],
	experience: [
		{ kind: 'text', key: 'role', label: 'Puesto' },
		{ kind: 'text', key: 'company', label: 'Empresa', nullable: true },
		{ kind: 'number', key: 'from', label: 'Desde (año)', min: 1980, max: 2100, nullable: true },
		{
			kind: 'number',
			key: 'to',
			label: 'Hasta (año; vacío si sigues)',
			min: 1980,
			max: 2100,
			nullable: true
		},
		{ kind: 'localized', key: 'period', label: 'Periodo (si no hay años)' },
		{ kind: 'localized', key: 'summary', label: 'Resumen', multiline: true },
		{ kind: 'localized', key: 'scale', label: 'Escala: equipo, volumen, módulos', multiline: true },
		{ kind: 'localized', key: 'outcome', label: 'Decisión o resultado medible', multiline: true }
	]
};

const uiLabels: Record<(typeof UI_KEYS)[number], string> = {
	aboutTitle: 'Título: Sobre mí',
	blogTitle: 'Título: Blog',
	experienceTitle: 'Título: Experiencia',
	skillsTitle: 'Título: Skills',
	educationTitle: 'Título: Estudios',
	projectsTitle: 'Título: Side Projects',
	menu: 'Botón del menú en móvil',
	readBlog: 'Botón «leer el blog» de la portada',
	seeProjects: 'Botón «ver proyectos» de la portada',
	draft: 'Aviso «borrador»',
	minRead: '«min de lectura»',
	closePost: 'Botón «cerrar artículo» del lector',
	backToBlog: 'Botón «volver al blog»',
	inThisPost: 'Nombre del índice para lectores de pantalla',
	contents: 'Título del índice plegado (móvil)',
	show: 'Índice plegado: «ver»',
	hide: 'Índice plegado: «ocultar»',
	keepReading: 'Título «seguir leyendo»',
	previousPost: '«Artículo anterior»',
	nextPost: '«Artículo siguiente»',
	firstPost: 'Final del único artículo',
	followRss: 'Botón «suscribirse por RSS»',
	share: 'Botón «compartir» de un artículo',
	linkCopied: 'Aviso «enlace copiado» al compartir',
	since: '«desde {from}», con el año',
	fromTo: '«de {from} a {to}», con los años'
};

export const sectionFields: { [S in SiteSection]: FieldsFor<Site[S]> } = {
	meta: [{ kind: 'localized', key: 'description', label: 'Meta description', multiline: true }],
	social: [{ kind: 'links', key: 'links', label: 'Enlaces', localized: false }],
	nav: [{ kind: 'links', key: 'links', label: 'Enlaces (#sección)', localized: true }],
	hero: [
		{ kind: 'strings', key: 'names', label: 'Nombres que rotan', hint: 'Uno por línea, tres' },
		{ kind: 'localized', key: 'headline', label: 'Titular' },
		{ kind: 'localized', key: 'tagline', label: 'Lema', multiline: true }
	],
	about: [{ kind: 'localizedList', key: 'paragraphs', label: 'Párrafos' }],
	blog: [{ kind: 'localized', key: 'intro', label: 'Descripción del RSS', multiline: true }],
	education: [
		{ kind: 'localized', key: 'degree', label: 'Titulación' },
		{ kind: 'text', key: 'school', label: 'Centro' }
	],
	quote: [
		{ kind: 'text', key: 'text', label: 'Cita' },
		{ kind: 'text', key: 'author', label: 'Autor' }
	],
	footer: [
		{ kind: 'text', key: 'brand', label: 'Marca' },
		{ kind: 'text', key: 'site', label: 'Nombre del sitio (tarjeta al compartir)' },
		{ kind: 'text', key: 'siteUrl', label: 'URL del sitio' }
	],
	ui: UI_KEYS.map((key) => ({ kind: 'localized', key, label: uiLabels[key] }))
};

// --- Blank values ------------------------------------------------------------------

export const blankLocalized = (): Localized => ({ es: '', en: '' });

export const blankEntity: { [K in CollectionName]: () => Entities[K] } = {
	posts: () => ({
		slug: '',
		status: 'draft',
		date: null,
		cover: null,
		tags: [],
		title: blankLocalized(),
		excerpt: blankLocalized(),
		body: blankLocalized()
	}),
	projects: () => ({
		name: '',
		featured: false,
		projectUrl: '',
		productionUrl: null,
		technologies: [],
		description: blankLocalized()
	}),
	skills: () => ({ name: '', detail: blankLocalized(), since: null, project: null }),
	experience: () => ({
		role: '',
		company: null,
		from: null,
		to: null,
		period: blankLocalized(),
		summary: blankLocalized(),
		scale: blankLocalized(),
		outcome: blankLocalized()
	})
};

export function exhaustive(value: never): never {
	throw new Error(`Unhandled case: ${String(value)}`);
}
