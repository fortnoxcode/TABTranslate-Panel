import {
	assertProjectAccess,
	getProjectByIdOrThrow,
	getProjectPendingSubmissionCount
} from '$lib/server/translation-app';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const { currentUser } = await event.parent();
	const { project } = await getProjectByIdOrThrow(event.params.appId);

	assertProjectAccess(project, currentUser);

	return {
		project,
		currentUser,
		isAdmin: currentUser?.role === 'admin',
		pendingSubmissionCount:
			currentUser?.role === 'admin' ? await getProjectPendingSubmissionCount(project.id) : 0
	};
};
