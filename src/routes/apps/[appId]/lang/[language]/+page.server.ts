import { error, fail } from '@sveltejs/kit';
import {
	assertAdmin,
	assertEditor,
	assertProjectAccess,
	getProjectByIdOrThrow,
	rowAnchorId,
	syncCurrentUser,
	updateProjectTranslation,
	createSuggestion
} from '$lib/server/translation-app';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { project, currentUser, isAdmin } = await event.parent();
	const language = event.params.language;

	if (!project.languages.includes(language)) {
		throw error(404, 'Language not found');
	}

	return {
		language,
		isAdmin,
		canSuggest: !!currentUser && currentUser.role !== 'banned',
		rows: project.rows.map((row) => ({
			key: row.key,
			primaryValue: row.values[project.primaryLanguage] ?? '',
			currentValue: row.values[language] ?? '',
			anchorId: rowAnchorId(row.key)
		}))
	};
};

export const actions: Actions = {
	saveTranslation: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		const { project } = await getProjectByIdOrThrow(event.params.appId);
		assertProjectAccess(project, currentUser);
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const key = String(form.get('key') ?? '');
		const value = String(form.get('value') ?? '');

		if (!key) {
			return fail(400, { saveError: 'Translation key is required' });
		}

		if (!project.languages.includes(event.params.language)) {
			return fail(404, { saveError: 'Language not found' });
		}

		await updateProjectTranslation(event.params.appId, key, event.params.language, value);
		return { saveSuccess: key };
	},
	submitSuggestion: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		const { project } = await getProjectByIdOrThrow(event.params.appId);
		assertProjectAccess(project, currentUser);
		assertEditor(currentUser);

		const form = await event.request.formData();
		const key = String(form.get('key') ?? '');
		const suggestion = String(form.get('suggestion') ?? '').trim();
		const comment = String(form.get('comment') ?? '').trim();

		if (!key || !suggestion) {
			return fail(400, { submitError: 'Key and suggestion are required' });
		}

		if (!project.languages.includes(event.params.language)) {
			return fail(404, { submitError: 'Language not found' });
		}

		try {
			await createSuggestion({
				appId: event.params.appId,
				key,
				language: event.params.language,
				suggestion,
				comment,
				authorId: currentUser.id
			});
		} catch (caught) {
			if (caught instanceof Response) {
				throw caught;
			}

			const status =
				typeof caught === 'object' &&
				caught !== null &&
				'status' in caught &&
				typeof caught.status === 'number'
					? caught.status
					: 400;

			if (status === 429) {
				return fail(429, {
					submitRateLimitReached: true,
					submitRateLimitMessage:
						caught instanceof Error
							? caught.message
							: 'Suggestion per-hour limit is reached.'
				});
			}

			return fail(status, {
				submitError: caught instanceof Error ? caught.message : 'Could not submit suggestion'
			});
		}

		return { submitSuccess: key };
	}
};
