import { defineParams } from '@sveltejs/kit/params';
import { PREFIXED_LOCALES } from '@jzb/domain';

export const params = defineParams({
	/**
	 * The optional language segment of a URL. Only the non-default languages
	 * have one: `/en/...` matches, while Spanish lives at the root, so `/es` is
	 * not a page.
	 */
	lang: (param) => PREFIXED_LOCALES.find((lang) => lang === param)
});
