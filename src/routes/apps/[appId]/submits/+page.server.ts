import { fail } from '@sveltejs/kit';
import {
	DELETED_USER_LABEL,
	assertAdmin,
	getProjectSubmissions,
	listUsers,
	setSubmissionStatus,
	syncCurrentUser,
	type SubmissionStatus
} from '$lib/server/translation-app';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { project, currentUser } = await event.parent();
	assertAdmin(currentUser);

	const [users, submissions] = await Promise.all([listUsers(), getProjectSubmissions(project.id)]);

	return {
		submissions: submissions.map((submission) => ({
			...submission,
			authorName: users.find((user) => user.id === submission.authorId)?.name ?? DELETED_USER_LABEL
		}))
	};
};

export const actions: Actions = {
	setStatus: async (event) => {
		const currentUser = await syncCurrentUser(await event.locals.auth());
		assertAdmin(currentUser);

		const form = await event.request.formData();
		const submissionId = String(form.get('submissionId') ?? '');
		const status = String(form.get('status') ?? '') as SubmissionStatus;

		if (!submissionId) {
			return fail(400, { submitError: 'Submission ID is required' });
		}

		if (!['pending', 'accepted', 'declined'].includes(status)) {
			return fail(400, { submitError: 'Invalid status value' });
		}

		await setSubmissionStatus(submissionId, status);
		return { changed: submissionId };
	}
};
