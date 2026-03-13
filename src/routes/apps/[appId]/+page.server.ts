import { fail } from '@sveltejs/kit';
import {
	assertAdmin,
	assertProjectAccess,
	getProjectByIdOrThrow,
	getProjectSubmissions,
	mergeProjectCsv,
	replaceProjectCsv,
	syncCurrentUser
} from '$lib/server/translation-app';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { project, isAdmin } = await event.parent();
	const pending = isAdmin
		? (await getProjectSubmissions(project.id)).filter(
				(submission) => submission.status === 'pending'
			).length
		: 0;

	return {
		project,
		isAdmin,
		stats: {
			rows: project.rows.length,
			languages: project.languages.length,
			pending
		}
	};
};

export const actions: Actions = {
	mergeCsv: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		const { project } = await getProjectByIdOrThrow(event.params.appId);
		assertProjectAccess(project, currentUser);
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const file = form.get('csv');
		const projectId = event.params.appId;

		if (!(file instanceof File) || file.size === 0) {
			return fail(400, { csvError: 'Select a CSV file first' });
		}

		if (!file.name.toLowerCase().endsWith('.csv')) {
			return fail(400, { csvError: 'Only CSV files are supported' });
		}

		try {
			const result = await mergeProjectCsv(projectId, file.name, await file.text());

			return {
				mergeSuccess: true,
				mergeSummary: {
					newKeys: result.newKeys.length,
					updatedKeys: result.updatedKeys.length
				}
			};
		} catch (err) {
			if (err instanceof Response) {
				throw err;
			}

			return fail(400, {
				csvError: err instanceof Error ? err.message : 'Could not merge CSV file'
			});
		}
	},
	replaceCsv: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		const { project } = await getProjectByIdOrThrow(event.params.appId);
		assertProjectAccess(project, currentUser);
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const file = form.get('csv');
		const projectId = event.params.appId;

		if (!(file instanceof File) || file.size === 0) {
			return fail(400, { csvError: 'Select a CSV file first' });
		}

		if (!file.name.toLowerCase().endsWith('.csv')) {
			return fail(400, { csvError: 'Only CSV files are supported' });
		}

		try {
			await replaceProjectCsv(projectId, file.name, await file.text());
			return { replaceSuccess: true };
		} catch (err) {
			if (err instanceof Response) {
				throw err;
			}

			return fail(400, {
				csvError: err instanceof Error ? err.message : 'Could not replace CSV file'
			});
		}
	}
};
