import { redirect } from '@sveltejs/kit';
import {
	assertAdmin,
	assertProjectAccess,
	deleteProject,
	getProjectByIdOrThrow,
	syncCurrentUser
} from '$lib/server/translation-app';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	const currentUser = await syncCurrentUser(await event.locals.auth());
	const { project } = await getProjectByIdOrThrow(event.params.appId);

	assertProjectAccess(project, currentUser);
	assertAdmin(currentUser);

	await deleteProject(project.id);
	throw redirect(303, '/');
};
