<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, FolderOpen, Globe, Lock } from 'svelte-lucide';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<section class="mt-8">
	<!-- <div class="mb-4 flex items-center justify-between gap-3"></div> -->
	<div class="mb-4 flex items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<div class="bg-primary/10 text-primary rounded-box grid h-11 w-11 place-items-center">
				<FolderOpen class="h-5 w-5" />
			</div>
			<h2 class="text-2xl font-bold">Apps</h2>
		</div>
	</div>

	{#if data.projects.length === 0}
		<div
			class="empty-state bg-base-100 rounded-box border-base-300 border border-dashed p-8 text-center shadow-sm"
		>
			<h3 class="text-xl font-semibold">No apps yet</h3>
			<p class="text-base-content/60 mt-2">
				Create one from the admin panel, then upload a CSV file to generate language pages.
			</p>
		</div>
	{:else}
		<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
			{#each data.projects as project (project)}
				<a
					class="card bg-base-100 border-base-300 border shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
					href={resolve(`/apps/${project.id}`)}
				>
					<div class="card-body">
						<div class="flex items-start justify-between gap-3">
							<h3 class="card-title">{project.name}</h3>
							<span
								class="badge gap-1 {project.visibility === 'public'
									? 'badge-success'
									: 'badge-warning'} badge-outline"
							>
								{#if project.visibility === 'public'}
									<Globe class="h-3.5 w-3.5" />
								{:else}
									<Lock class="h-3.5 w-3.5" />
								{/if}
								{project.visibility}
							</span>
						</div>
						<p class="text-base-content/60 text-sm">
							{project.languages.length > 0
								? `${project.languages.length} languages, primary ${project.primaryLanguage}`
								: 'No CSV uploaded yet'}
						</p>
						<div class="card-actions mt-3 justify-end">
							<span class="btn btn-sm btn-primary gap-2">
								<span>Open</span>
								<ArrowRight class="h-4 w-4" />
							</span>
						</div>
					</div>
				</a>
			{/each}
		</div>
	{/if}
</section>
