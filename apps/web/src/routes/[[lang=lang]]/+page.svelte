<script lang="ts">
	import { alternatePaths, localePath, placeAndTime } from '@jzb/domain';
	import { lang, t } from '#lib/i18n.svelte.ts';
	import About from '#lib/components/About.svelte';
	import Blog from '#lib/components/Blog.svelte';
	import CodeBand from '#lib/components/CodeBand.svelte';
	import Hero from '#lib/components/Hero.svelte';
	import Quote from '#lib/components/Quote.svelte';
	import Row from '#lib/components/Row.svelte';
	import Section from '#lib/components/Section.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import SiteNav from '#lib/components/SiteNav.svelte';
	import SocialLinks from '#lib/components/SocialLinks.svelte';

	let { data } = $props();

	// The read model built at prerender time: whether there is a blog, project
	// order, the featured post. This page only hands each section its slice.
	const view = $derived(data.view);
	const site = $derived(view.site);
	const ui = $derived(site.ui);
	const origin = $derived(site.footer.siteUrl);
	const years = (from: number | null, to: number | null = null) =>
		from === null
			? null
			: t(to === null ? ui.since : ui.fromTo)
					.replace('{from}', String(from))
					.replace('{to}', String(to));
	const absolute = (path: string) => new URL(path, origin).href;
</script>

<Seo
	title="Jose Zambudio Bernabeu"
	description={t(site.meta.description)}
	url={absolute(localePath(lang.current, '/'))}
	alternates={alternatePaths('/')}
	locale={lang.current}
	jsonLd={{
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: 'Jose Zambudio Bernabeu',
		url: site.footer.siteUrl,
		jobTitle: 'Odoo senior developer',
		sameAs: site.social.links.map((link) => link.href)
	}}
/>

<div class="site">
	<SiteNav links={view.nav} menu={ui.menu} />
	<main id="main" tabindex="-1">
		<Hero names={site.hero.names} title={t(site.hero.headline)}>
			<p class="large">{t(site.hero.tagline)}</p>
			<p class="actions">
				{#if view.blog}
					<a class="button primary" href="#blog">{t(ui.readBlog)}</a>
				{/if}
				<a class={['button', !view.blog && 'primary']} href="#projects">{t(ui.seeProjects)}</a>
			</p>
			<SocialLinks links={site.social.links} />
		</Hero>
		<CodeBand />
		<About title={ui.aboutTitle} about={site.about} />
		{#if view.blog}
			<Blog blog={view.blog} {ui} />
		{/if}
		<Quote quote={site.quote} />
		<Section id="projects" title={t(ui.projectsTitle)}>
			<ul class="rows">
				{#each view.projects as project (project.name)}
					<Row title={project.name} href={project.projectUrl} external>
						<p>{t(project.description)}</p>
					</Row>
				{/each}
			</ul>
		</Section>
		<Section id="experiencia" title={t(ui.experienceTitle)}>
			<ul class="rows">
				{#each view.experience as job (job.role)}
					<Row title={job.role}>
						<p>{[job.summary, job.scale, job.outcome].map(t).filter(Boolean).join(' ')}</p>
						<p>{placeAndTime(job.company, years(job.from, job.to) ?? t(job.period))}</p>
					</Row>
				{/each}
			</ul>
		</Section>
		<Section id="skills" title={t(ui.skillsTitle)}>
			<ul class="rows double">
				{#each view.skills as skill (skill.name)}
					<Row title={skill.name}>
						<p>{t(skill.detail)}</p>
						{#if skill.project || skill.since}
							<p>{placeAndTime(skill.project, years(skill.since))}</p>
						{/if}
					</Row>
				{/each}
			</ul>
		</Section>
		<Section id="estudios" title={t(ui.educationTitle)}>
			<ul class="rows">
				<Row title={t(site.education.degree)}><p>{site.education.school}</p></Row>
			</ul>
		</Section>
	</main>
	<SiteFooter footer={site.footer} social={site.social.links} hasPosts={view.blog !== null} />
</div>
