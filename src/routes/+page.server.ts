import { getVisibleProjects } from '$lib/server/translation-app';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { currentUser } = await event.parent();

	return {
		projects: await getVisibleProjects(currentUser)
	};
};
