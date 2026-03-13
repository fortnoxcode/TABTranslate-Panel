import { error, fail } from '@sveltejs/kit';
import { signOut } from '../../auth';
import {
	deleteUser,
	getUserSubmissions,
	listProjects,
	syncCurrentUser,
	updateProfilePrivacy
} from '$lib/server/translation-app';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const currentUser = await syncCurrentUser(await event.locals.auth());

	if (!currentUser) {
		throw error(401, 'Sign in required');
	}

	const [projects, submissions] = await Promise.all([
		listProjects(),
		getUserSubmissions(currentUser.id)
	]);
	const mappedSubmissions = submissions.map((submission) => ({
		...submission,
		projectName: projects.find((project) => project.id === submission.appId)?.name ?? 'Unknown app'
	}));

	return {
		currentUser,
		submissions: mappedSubmissions
	};
};

export const actions: Actions = {
	updatePrivacy: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());

		if (!currentUser) {
			throw error(401, 'Sign in required');
		}

		const form = await event.request.formData();
		await updateProfilePrivacy(currentUser.id, form.get('anonymousContributions') === 'on');
		return { saved: true };
	},
	deleteProfile: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());

		if (!currentUser) {
			throw error(401, 'Sign in required');
		}

		try {
			await deleteUser(currentUser.id);
		} catch (caught) {
			return fail(400, {
				deleteError: caught instanceof Error ? caught.message : 'Failed to delete profile'
			});
		}

		return signOut(event);
	}
};
