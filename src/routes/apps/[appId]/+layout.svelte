<script lang="ts">
	import { page } from '$app/state';
	import {
		FileOutput,
		Files,
		FolderOpen,
		Globe,
		History,
		Languages,
		Lock,
		MessageSquare,
		Trash2,
		Users
	} from 'svelte-lucide';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: any } = $props();

	const isActive = (path: string) => page.url.pathname === path;
	const languageDisplayNames = new Intl.DisplayNames(['en'], { type: 'language' });
	const regionDisplayNames = new Intl.DisplayNames(['en'], { type: 'region' });

	function getLanguageMeta(code: string) {
		const [languagePart, regionPart] = code.split('_');
		const normalizedLanguage = languagePart.toLowerCase();
		const normalizedRegion = regionPart?.toUpperCase();

		return {
			code,
			name: languageDisplayNames.of(normalizedLanguage) ?? code,
			region: normalizedRegion
				? (regionDisplayNames.of(normalizedRegion) ?? normalizedRegion)
				: null
		};
	}
</script>

<div class="space-y-6">
	<section class="card bg-base-100 border-base-300 border shadow-sm">
		<div class="card-body">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div>
					<div class="flex flex-wrap items-center gap-2">
						<FolderOpen class="text-primary h-7 w-7" />
						<h1 class="text-3xl font-bold">{data.project.name}</h1>
						<span class="badge badge-outline">{data.project.visibility}</span>
					</div>
					<p class="text-base-content/60 mt-2">
						{data.project.languages.length > 0
							? `${data.project.languages.length} languages · primary ${data.project.primaryLanguage}`
							: 'Upload a CSV file to generate language pages'}
					</p>
				</div>

				{#if data.isAdmin}
					<div class="flex flex-wrap items-center gap-2">
						<form method="POST" action={`/apps/${data.project.id}/visibility`}>
							<input type="hidden" name="redirectTo" value={page.url.pathname} />
							<button class="btn btn-outline gap-2" type="submit">
								{#if data.project.visibility === 'public'}
									<Lock class="h-4 w-4" />
									<span>Make private</span>
								{:else}
									<Globe class="h-4 w-4" />
									<span>Make public</span>
								{/if}
							</button>
						</form>

						<a class="btn btn-outline gap-2" href={`/apps/${data.project.id}/export`}>
							<FileOutput class="h-4 w-4" />
							<span>Export CSV</span>
						</a>

						<form
							method="POST"
							action={`/apps/${data.project.id}/delete`}
							onsubmit={(event) => {
								if (!confirm(`Delete "${data.project.name}"? This cannot be undone.`)) {
									event.preventDefault();
								}
							}}
						>
							<button class="btn btn-error btn-outline gap-2" type="submit">
								<Trash2 class="h-4 w-4" />
								<span>Delete</span>
							</button>
						</form>
					</div>
				{/if}
			</div>

			<div class="tabs tabs-box bg-base-200/60 mt-4 flex-wrap gap-2 p-2">
				<a
					class="tab gap-2 {isActive(`/apps/${data.project.id}`) ? 'tab-active' : ''}"
					href={`/apps/${data.project.id}`}
				>
					<Files class="h-4 w-4" />
					Overview
				</a>
				{#if data.isAdmin}
					<a
						class="tab gap-2 {isActive(`/apps/${data.project.id}/submits`) ? 'tab-active' : ''}"
						href={`/apps/${data.project.id}/submits`}
					>
						<span class="indicator">
							{#if data.pendingSubmissionCount > 0}
								<span class="indicator-item badge badge-error badge-xs min-w-5 px-1.5">
									{data.pendingSubmissionCount}
								</span>
							{/if}
							<span class="flex items-center gap-2">
								<MessageSquare class="h-4 w-4" />
								Submits
							</span>
						</span>
					</a>
				{/if}
				<a
					class="tab gap-2 {isActive(`/apps/${data.project.id}/contributors`) ? 'tab-active' : ''}"
					href={`/apps/${data.project.id}/contributors`}
				>
					<Users class="h-4 w-4" />
					Contributors
				</a>
				<a
					class="tab gap-2 {isActive(`/apps/${data.project.id}/history`) ? 'tab-active' : ''}"
					href={`/apps/${data.project.id}/history`}
				>
					<History class="h-4 w-4" />
					History
				</a>
			</div>

			{#if data.project.languages.length > 0}
				<div class="border-base-300 bg-base-200/35 mt-5 rounded-2xl border p-3">
					<div class="mb-3 flex items-center gap-2 px-1">
						<div class="bg-primary/10 text-primary rounded-box grid h-9 w-9 place-items-center">
							<Languages class="h-4 w-4" />
						</div>
						<div>
							<div class="text-sm font-semibold">Language pages</div>
							<div class="text-base-content/60 text-xs">
								Jump directly to a locale and edit or review translation rows.
							</div>
						</div>
					</div>

					<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
						{#each data.project.languages as language}
							{@const meta = getLanguageMeta(language)}
							<a
								class:border-primary={page.url.pathname ===
									`/apps/${data.project.id}/lang/${language}`}
								class:bg-primary={page.url.pathname === `/apps/${data.project.id}/lang/${language}`}
								class:text-primary-content={page.url.pathname ===
									`/apps/${data.project.id}/lang/${language}`}
								class:bg-base-100={page.url.pathname !==
									`/apps/${data.project.id}/lang/${language}`}
								class="rounded-box border-base-300 hover:border-primary/50 hover:bg-base-100/80 flex min-h-24 flex-col justify-between border p-3 shadow-sm transition"
								href={`/apps/${data.project.id}/lang/${language}`}
							>
								<div class="flex items-center justify-between gap-2">
									<span
										class="badge badge-outline font-mono text-[11px] tracking-wide {page.url
											.pathname === `/apps/${data.project.id}/lang/${language}`
											? 'border-primary-content/30'
											: ''}"
									>
										{language}
									</span>
									{#if language === data.project.primaryLanguage}
										<span
											class="badge badge-sm border-0 {page.url.pathname ===
											`/apps/${data.project.id}/lang/${language}`
												? 'bg-primary-content/15'
												: 'bg-base-300/70'}"
										>
											Primary
										</span>
									{/if}
								</div>

								<div class="mt-3">
									<div class="font-semibold leading-tight">{meta.name}</div>
									{#if meta.region}
										<div
											class="mt-1 text-xs {page.url.pathname ===
											`/apps/${data.project.id}/lang/${language}`
												? 'text-primary-content/70'
												: 'text-base-content/60'}"
										>
											{meta.region}
										</div>
									{/if}
								</div>
							</a>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</section>

	{@render children?.()}
</div>
