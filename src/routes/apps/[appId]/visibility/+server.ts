import { redirect } from '@sveltejs/kit';
import {
	assertAdmin,
	assertProjectAccess,
	getProjectByIdOrThrow,
	syncCurrentUser,
	type ProjectVisibility,
	updateProjectVisibility
} from '$lib/server/translation-app';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	const currentUser = await syncCurrentUser(await event.locals.auth());
	const { project } = await getProjectByIdOrThrow(event.params.appId);
	const form = await event.request.formData();

	assertProjectAccess(project, currentUser);
	assertAdmin(currentUser);

	const nextVisibility = (project.visibility === 'public' ? 'admins' : 'public') as ProjectVisibility;
	await updateProjectVisibility(project.id, nextVisibility);

	const redirectTo = String(form.get('redirectTo') ?? '');
	const fallbackPath = `/apps/${project.id}`;
	const targetPath = redirectTo.startsWith(`/apps/${project.id}`) ? redirectTo : fallbackPath;

	throw redirect(303, targetPath);
};
