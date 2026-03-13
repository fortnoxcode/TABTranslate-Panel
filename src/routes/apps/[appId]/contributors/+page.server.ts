import { getProjectContributors } from '$lib/server/translation-app';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { project } = await event.parent();

	return {
		contributors: await getProjectContributors(project.id)
	};
};
