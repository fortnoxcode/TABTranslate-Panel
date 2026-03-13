import { error } from '@sveltejs/kit';
import {
	assertAdmin,
	assertProjectAccess,
	exportProjectCsv,
	getProjectByIdOrThrow,
	syncCurrentUser
} from '$lib/server/translation-app';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	const currentUser = await syncCurrentUser(await event.locals.auth());
	const { project } = await getProjectByIdOrThrow(event.params.appId);

	assertProjectAccess(project, currentUser);
	assertAdmin(currentUser);

	if (!project.languages.length) {
		throw error(400, 'Project has no CSV data to export');
	}

	return new Response(exportProjectCsv(project), {
		headers: {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': `attachment; filename="${project.name.replace(/[^a-z0-9_-]+/gi, '_')}.csv"`
		}
	});
};
