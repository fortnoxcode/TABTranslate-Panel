<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Languages, LayoutDashboard, LogOut, User } from 'svelte-lucide';
	import DiscordIcon from '$lib/components/icons/DiscordIcon.svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: any } = $props();
</script>

<svelte:head>
	<title>{data.appTitle}</title>
	<meta name="title" content={data.appTitle} />
	<meta property="og:title" content={data.appTitle} />
	<meta property="og:site_name" content={data.appTitle} />
	<meta name="twitter:title" content={data.appTitle} />
</svelte:head>

<div
	id="app-theme-root"
	class="text-base-content relative flex min-h-screen flex-col"
	data-theme={data.theme}
>
	<div class="pointer-events-none fixed inset-0 -z-10"></div>

	<div class="sticky top-4 z-30 mx-auto w-full max-w-7xl px-4">
		<div
			class="navbar border-base-300/70 bg-base-100/80 rounded-box border px-2 shadow-sm backdrop-blur"
		>
			<div class="flex w-full items-center gap-3">
				<a class="btn btn-ghost gap-2 text-lg font-semibold" href={resolve('/')}>
					<Languages class="h-5 w-5" />
					<span>{data.appTitle}</span>
				</a>

				<div class="ml-auto flex items-center gap-2">
					{#if data.currentUser}
						<a class="btn btn-ghost btn-sm gap-2" href={resolve('/profile')}>
							<User class="h-4 w-4" />
							<span>Profile</span>
						</a>
						{#if data.currentUser.role === 'admin'}
							<a class="btn btn-ghost btn-sm gap-2" href={resolve('/admin')}>
								<LayoutDashboard class="h-4 w-4" />
								<span>Admin panel</span>
							</a>
						{/if}
						<form method="POST" action="/signout">
							<input type="hidden" name="redirectTo" value={page.url.pathname} />
							<button class="btn btn-primary btn-sm gap-2" type="submit">
								<LogOut class="h-4 w-4" />
								<span>Sign out</span>
							</button>
						</form>
					{:else}
						<form method="POST" action="/signin">
							<input type="hidden" name="providerId" value="discord" />
							<input type="hidden" name="redirectTo" value={page.url.pathname} />
							<button class="btn btn-primary btn-sm gap-2" type="submit">
								<DiscordIcon class="h-4 w-4" />
								<span>Sign in with Discord</span>
							</button>
						</form>
					{/if}
				</div>
			</div>
		</div>
	</div>

	{#if data.currentUser?.role === 'banned'}
		<div class="mx-auto mt-4 max-w-7xl px-4">
			<div class="alert alert-error">
				<span
					>Your account is banned. You can still sign in, but project access and edits are blocked.</span
				>
			</div>
		</div>
	{/if}

	<div class="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
		{@render children?.()}
	</div>

	{#if data.showFooter}
		<footer class="footer footer-center text-base-content/70 px-4 pb-6 pt-2 text-sm">
			<div class="flex flex-wrap items-center justify-center gap-1">
				<span>Made with</span>
				<span class="text-rotate duration-20000 inline-block align-middle">
					<span class="justify-items-center">
						<span>❤️</span>
						<span>🧡</span>
						<span>💛</span>
						<span>💚</span>
						<span>🤖</span>
					</span>
				</span>
				<span>by</span>
				<a
					class="link link-hover link-primary font-semibold"
					href="https://tab.mk"
					target="_blank"
					rel="noreferrer noopener"
				>
					TAB_mk
				</a>
			</div>
		</footer>
	{/if}
</div>
