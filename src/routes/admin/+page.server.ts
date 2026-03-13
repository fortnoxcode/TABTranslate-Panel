import { fail } from '@sveltejs/kit';
import {
	DAISYUI_THEMES,
	assertAdmin,
	createProject,
	deleteUser as deleteAppUser,
	getAppTitle,
	listProjects,
	listUsers,
	syncCurrentUser,
	type AppRole,
	getAppTheme,
	getSubmissionRateLimit,
	type ProjectVisibility,
	updateAppTitle,
	updateAppTheme,
	updateSubmissionRateLimit,
	updateUserRole
} from '$lib/server/translation-app';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { currentUser } = await event.parent();
	assertAdmin(currentUser);

	const [users, projects, currentTheme, submissionRateLimit, currentAppTitle] = await Promise.all([
		listUsers(),
		listProjects(),
		getAppTheme(),
		getSubmissionRateLimit(),
		getAppTitle()
	]);

	return {
		users,
		projects,
		currentTheme,
		availableThemes: DAISYUI_THEMES,
		submissionRateLimit,
		currentAppTitle
	};
};

export const actions: Actions = {
	createProject: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const name = String(form.get('name') ?? '').trim();
		const visibility = String(form.get('visibility') ?? 'public') as ProjectVisibility;

		if (!name) {
			return fail(400, { createError: 'Project name is required' });
		}

		if (visibility !== 'public' && visibility !== 'admins') {
			return fail(400, { createError: 'Invalid visibility value' });
		}

		await createProject(name, visibility);
		return { createSuccess: true };
	},
	setTheme: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const theme = String(form.get('theme') ?? '').trim();

		if (!theme) {
			return fail(400, { themeError: 'Theme is required' });
		}

		await updateAppTheme(theme);
		return { themeSuccess: true };
	},
	setAppTitle: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const appTitle = String(form.get('appTitle') ?? '').trim();

		if (!appTitle) {
			return fail(400, { titleError: 'App title is required' });
		}

		await updateAppTitle(appTitle);
		return { titleSuccess: true };
	},
	setSubmissionLimit: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const rawLimit = Number(form.get('submissionRateLimit'));

		if (!Number.isFinite(rawLimit) || rawLimit < 0 || !Number.isInteger(rawLimit)) {
			return fail(400, { limitError: 'Submission limit must be a whole number from 0 or higher.' });
		}

		await updateSubmissionRateLimit(rawLimit);
		return { limitSuccess: true };
	},
	deleteUser: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const userId = String(form.get('userId') ?? '');

		if (!userId) {
			return fail(400, { userError: 'User ID is required' });
		}

		if (userId === currentUser.id) {
			return fail(400, { userError: 'Use your profile page to delete your own account.' });
		}

		try {
			await deleteAppUser(userId);
		} catch (caught) {
			return fail(400, {
				userError: caught instanceof Error ? caught.message : 'Failed to delete user'
			});
		}

		return { deleteSuccess: true };
	},
	setRole: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const userId = String(form.get('userId') ?? '');
		const role = String(form.get('role') ?? '') as AppRole;

		if (!userId) {
			return fail(400, { roleError: 'User ID is required' });
		}

		if (!['editor', 'admin', 'banned'].includes(role)) {
			return fail(400, { roleError: 'Invalid role' });
		}

		await updateUserRole(userId, role);
		return { roleSuccess: true };
	}
};
