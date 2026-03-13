import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import type { SvelteKitAuthConfig } from '@auth/sveltekit';
import Discord, { type DiscordProfile } from '@auth/sveltekit/providers/discord';
import { UnstorageAdapter } from '@auth/unstorage-adapter';
import { createStorage } from 'unstorage';
import redisDriver from 'unstorage/drivers/redis';

const REQUIRED_SIGN_IN_ENV_VARS = [
	'AUTH_DISCORD_ID',
	'AUTH_DISCORD_SECRET',
	'AUTH_REDIS_URL'
] as const;

const DEV_FALLBACK_AUTH_SECRET = 'dev-fallback-auth-secret-change-me-2026';

type RequiredSignInEnvVar = (typeof REQUIRED_SIGN_IN_ENV_VARS)[number];

const storage = env.AUTH_REDIS_URL
	? createStorage({
			driver: redisDriver({
				url: env.AUTH_REDIS_URL,
				base: 'auth:'
			})
		})
	: null;

function isTruthy(value: string | undefined) {
	return value === 'true' || value === '1';
}

function resolveAuthSecret() {
	if (env.AUTH_SECRET) {
		return env.AUTH_SECRET;
	}

	if (dev) {
		return DEV_FALLBACK_AUTH_SECRET;
	}

	throw new Error('AUTH_SECRET must be set before starting the app in production.');
}

export function getAuthDiagnostics() {
	const missing = REQUIRED_SIGN_IN_ENV_VARS.filter((name) => !env[name]) as RequiredSignInEnvVar[];

	return {
		canSignIn: missing.length === 0,
		missing,
		usesFallbackSecret: !env.AUTH_SECRET
	};
}

function getDiscordAvatarUrl(profile: DiscordProfile) {
	if (profile.avatar === null) {
		const defaultAvatarNumber =
			profile.discriminator === '0'
				? Number(BigInt(profile.id) >> BigInt(22)) % 6
				: parseInt(profile.discriminator, 10) % 5;

		return `https://cdn.discordapp.com/embed/avatars/${defaultAvatarNumber}.png`;
	}

	const format = profile.avatar.startsWith('a_') ? 'gif' : 'png';
	return `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.${format}`;
}

export function createAuthConfig(): SvelteKitAuthConfig {
	const diagnostics = getAuthDiagnostics();

	return {
		adapter: storage ? UnstorageAdapter(storage) : undefined,
		providers: diagnostics.canSignIn
			? [
					Discord({
						clientId: env.AUTH_DISCORD_ID,
						clientSecret: env.AUTH_DISCORD_SECRET,
						authorization: {
							params: {
								scope: 'identify'
							}
						},
						profile(profile) {
							return {
								id: profile.id,
								name: profile.username,
								image: getDiscordAvatarUrl(profile)
							};
						}
					})
				]
			: [],
		secret: resolveAuthSecret(),
		callbacks: {
			session({ session, user, token }) {
				if (session.user) {
					session.user.id = user?.id ?? token?.sub ?? undefined;
				}

				return session;
			}
		},
		session: {
			strategy: storage ? 'database' : 'jwt'
		},
		trustHost: dev || isTruthy(env.AUTH_TRUST_HOST)
	};
}
