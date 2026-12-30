import { defineParams } from '@sveltejs/kit/params';
import { COLLECTIONS, SITE_SECTIONS } from '@jzb/domain';

export const params = defineParams({
	collection: (param) => COLLECTIONS.find((name) => name === param),
	section: (param) => SITE_SECTIONS.find((name) => name === param)
});
