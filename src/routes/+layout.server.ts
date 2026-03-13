import { env } from '$env/dynamic/private';
import { getAppTheme, getAppTitle, syncCurrentUser } from '$lib/server/translation-app';
import type { LayoutServerLoad } from './$types';

function isTruthy(value: string | undefined) {
	return value === 'true' || value === '1';
}

export const load: LayoutServerLoad = async (event) => {
	const session = await event.locals.auth();
	const [currentUser, theme, appTitle] = await Promise.all([
		syncCurrentUser(session),
		getAppTheme(),
		getAppTitle()
	]);

	return {
		session: currentUser ? session : null,
		currentUser,
		theme,
		appTitle,
		showFooter: !isTruthy(env.APP_DISABLE_FOOTER)
	};
};
