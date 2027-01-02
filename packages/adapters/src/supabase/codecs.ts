import type { CollectionName, Entities } from '@jzb/domain';
import type { Database, Json } from './database.types.ts';

/*
 * The anti-corruption layer: the only place that knows both the database's
 * snake_case columns and the domain's shape. Everything leaving `fromRow` is
 * re-validated by the domain schema, so it may be loose; everything entering
 * `toRow` is already a valid domain value, so it can be exact. The defaults in
 * `fromRow` cover a remote database whose migrations have not run yet.
 */

type Tables = Database['public']['Tables'];
export type TableRow<K extends CollectionName> = Tables[K]['Row'];
export type TableInsert<K extends CollectionName> = Tables[K]['Insert'];

/** Columns shared by the `public` table and its `api` view. */
export type ContentColumns<K extends CollectionName> = Omit<
	TableRow<K>,
	'id' | 'created_at' | 'updated_at'
>;

export type Codec<K extends CollectionName> = {
	toRow: (
		entity: Entities[K]
	) => Omit<TableInsert<K>, 'id' | 'position' | 'created_at' | 'updated_at'>;
	fromRow: (row: ContentColumns<K>) => unknown;
};

const json = (value: unknown) => value as Json;

export const codecs: { [K in CollectionName]: Codec<K> } = {
	posts: {
		toRow: (post) => ({
			slug: post.slug,
			status: post.status,
			published_on: post.date,
			cover: post.cover,
			tags: post.tags,
			title: json(post.title),
			excerpt: json(post.excerpt),
			body: json(post.body)
		}),
		fromRow: (row) => ({
			slug: row.slug,
			status: row.status,
			date: row.published_on,
			cover: row.cover,
			tags: row.tags,
			title: row.title,
			excerpt: row.excerpt,
			body: row.body
		})
	},
	projects: {
		toRow: (project) => ({
			name: project.name,
			featured: project.featured,
			project_url: project.projectUrl,
			production_url: project.productionUrl,
			technologies: project.technologies,
			description: json(project.description)
		}),
		fromRow: (row) => ({
			name: row.name,
			featured: row.featured,
			projectUrl: row.project_url,
			productionUrl: row.production_url,
			technologies: row.technologies,
			description: row.description
		})
	},
	skills: {
		toRow: (skill) => ({
			name: skill.name,
			detail: json(skill.detail),
			since: skill.since,
			project: skill.project
		}),
		fromRow: (row) => ({
			name: row.name,
			detail: row.detail,
			since: row.since ?? null,
			project: row.project ?? null
		})
	},
	experience: {
		toRow: (role) => ({
			role: role.role,
			company: role.company,
			start_year: role.from,
			end_year: role.to,
			period: json(role.period),
			summary: json(role.summary),
			scale: json(role.scale),
			outcome: json(role.outcome)
		}),
		fromRow: (row) => ({
			role: row.role,
			company: row.company ?? null,
			from: row.start_year ?? null,
			to: row.end_year ?? null,
			period: row.period,
			summary: row.summary,
			scale: row.scale ?? { es: '', en: '' },
			outcome: row.outcome ?? { es: '', en: '' }
		})
	}
};
