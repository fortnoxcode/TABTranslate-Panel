import { SvelteKitAuth } from '@auth/sveltekit';
import { createAuthConfig } from '$lib/server/auth';

export const { handle, signIn, signOut } = SvelteKitAuth(async () => createAuthConfig());
