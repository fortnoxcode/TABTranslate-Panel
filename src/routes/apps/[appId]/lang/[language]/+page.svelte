<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		BadgeInfo,
		ChevronDown,
		KeyRound,
		Languages,
		MessageSquare,
		PencilLine,
		Save,
		Search
	} from 'svelte-lucide';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form?: ActionData } = $props();

	const INITIAL_ROWS = 40;
	const LOAD_STEP = 40;

	let searchQuery = $state('');
	let visibleCount = $state(INITIAL_ROWS);

	const enhanceSave: SubmitFunction = () => {
		return async ({ update }) => {
			await update({ reset: false });
		};
	};

	const normalizedSearch = $derived(searchQuery.trim().toLowerCase());
	const filteredRows = $derived.by(() => {
		if (!normalizedSearch) {
			return data.rows;
		}

		return data.rows.filter((row) => {
			const keyMatches = row.key.toLowerCase().includes(normalizedSearch);
			const currentTextMatches = row.currentValue.toLowerCase().includes(normalizedSearch);

			return keyMatches || currentTextMatches;
		});
	});
	const visibleRows = $derived(filteredRows.slice(0, visibleCount));
	const remainingRows = $derived(Math.max(filteredRows.length - visibleRows.length, 0));

	$effect(() => {
		normalizedSearch;
		visibleCount = INITIAL_ROWS;
	});
</script>

<section class="card bg-base-100 border-base-300 border shadow-sm">
	<div class="card-body gap-5">
		{#if form?.submitRateLimitReached}
			<div class="fixed right-4 top-24 z-50 w-full max-w-sm">
				<div class="alert alert-warning shadow-lg">
					<span>{form.submitRateLimitMessage || 'Suggestion per-hour limit is reached.'}</span>
				</div>
			</div>
		{/if}

		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="flex items-center gap-3">
				<div class="bg-primary/10 text-primary rounded-box grid h-11 w-11 place-items-center">
					<Languages class="h-5 w-5" />
				</div>
				<div>
					<h2 class="card-title text-2xl">Language: {data.language}</h2>
					<p class="text-base-content/60 text-sm">
						{#if data.canSuggest}
							Review current text and send a suggestion for admin approval.
						{:else}
							View-only mode. Sign in to submit suggestions.
						{/if}
					</p>
				</div>
			</div>

			<div class="stats bg-base-200/60 border-base-300 w-full border shadow-sm sm:w-auto">
				<div class="stat px-5 py-3">
					<div class="stat-title text-xs">Rows</div>
					<div class="stat-value text-primary text-2xl">{data.rows.length}</div>
				</div>
				<div class="stat px-5 py-3">
					<div class="stat-title text-xs">Mode</div>
					<div class="stat-value text-secondary text-lg">{data.isAdmin ? 'Admin' : 'Editor'}</div>
				</div>
			</div>
		</div>

		{#if form?.saveError}
			<div class="alert alert-error"><span>{form.saveError}</span></div>
		{/if}
		{#if form?.submitError && !form?.submitRateLimitReached}
			<div class="alert alert-error"><span>{form.submitError}</span></div>
		{/if}
		{#if form?.saveSuccess}
			<div class="alert alert-success"><span>Saved: {form.saveSuccess}</span></div>
		{/if}
		{#if form?.submitSuccess}
			<div class="alert alert-success"><span>Submitted: {form.submitSuccess}</span></div>
		{/if}

		<div class="border-base-300 bg-base-200/35 rounded-2xl border p-4">
			<div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
				<label class="form-control w-full lg:max-w-md">
					<div class="label pb-2">
						<span class="label-text text-xs font-semibold uppercase tracking-[0.16em]">
							Search
						</span>
					</div>
					<label class="input input-bordered flex items-center gap-2">
						<Search class="text-base-content/50 h-4 w-4 shrink-0" />
						<input
							class="w-full"
							type="text"
							placeholder="key or current text"
							bind:value={searchQuery}
						/>
					</label>
				</label>

				<div class="stats bg-base-100 border-base-300 w-full border shadow-sm sm:w-auto">
					<div class="stat px-5 py-3">
						<div class="stat-title text-xs">Showing</div>
						<div class="stat-value text-primary text-2xl">{visibleRows.length}</div>
					</div>
					<div class="stat px-5 py-3">
						<div class="stat-title text-xs">Matched</div>
						<div class="stat-value text-secondary text-2xl">{filteredRows.length}</div>
					</div>
				</div>
			</div>
		</div>

		<div class="space-y-4">
			{#if filteredRows.length === 0}
				<div
					class="border-base-300 text-base-content/60 rounded-box border border-dashed p-8 text-center"
				>
					No keys matched <code>{searchQuery}</code>.
				</div>
			{/if}

			{#each visibleRows as row (row.key)}
				<article
					id={row.anchorId}
					class="rounded-box border-base-300 bg-base-100 overflow-hidden border shadow-sm"
				>
					<div
						class="bg-base-200/60 border-base-300 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
					>
						<div class="flex min-w-0 items-center gap-3">
							<div class="bg-base-100 rounded-box grid h-9 w-9 shrink-0 place-items-center">
								<KeyRound class="text-primary h-4 w-4" />
							</div>
							<div class="min-w-0">
								<div
									class="text-base-content/60 text-[11px] font-semibold uppercase tracking-[0.18em]"
								>
									Key
								</div>
								<div class="truncate font-mono text-sm">{row.key}</div>
							</div>
						</div>

						<a class="link link-hover text-sm" href={`#${row.anchorId}`}>#{row.anchorId}</a>
					</div>

					<div class="grid gap-4 p-4 xl:grid-cols-[0.9fr_0.9fr_1.2fr]">
						<section class="space-y-2">
							<div class="text-base-content/55 text-xs font-semibold uppercase tracking-[0.16em]">
								Source text
							</div>
							<div class="rounded-box border-base-300 bg-base-200/50 min-h-28 border p-4">
								<div class="text-base-content/60 mb-2 flex items-center gap-2 text-xs font-medium">
									<Languages class="h-3.5 w-3.5" />
									<span>{data.project.primaryLanguage}</span>
								</div>
								<div class="whitespace-pre-wrap leading-6">{row.primaryValue || '—'}</div>
							</div>
						</section>

						<section class="space-y-2">
							<div class="text-base-content/55 text-xs font-semibold uppercase tracking-[0.16em]">
								Current text
							</div>

							{#if data.isAdmin}
								<form
									method="POST"
									action="?/saveTranslation"
									class="space-y-3"
									use:enhance={enhanceSave}
								>
									<input type="hidden" name="key" value={row.key} />
									<textarea
										class="textarea textarea-bordered min-h-28 w-full leading-6"
										name="value">{row.currentValue}</textarea
									>
									<button class="btn btn-primary btn-sm w-full gap-2" type="submit">
										<Save class="h-4 w-4" />
										<span>Save</span>
									</button>
								</form>
							{:else}
								<div class="rounded-box border-base-300 bg-base-200/50 min-h-28 border p-4">
									<div
										class="text-base-content/60 mb-2 flex items-center gap-2 text-xs font-medium"
									>
										<PencilLine class="h-3.5 w-3.5" />
										<span>{data.language}</span>
									</div>
									<div class="whitespace-pre-wrap leading-6">{row.currentValue || '—'}</div>
								</div>
							{/if}
						</section>

						<section class="space-y-2">
							<div class="text-base-content/55 text-xs font-semibold uppercase tracking-[0.16em]">
								{data.isAdmin ? 'Workflow' : 'Suggestion'}
							</div>

							{#if !data.isAdmin && data.canSuggest}
								<form
									method="POST"
									action="?/submitSuggestion"
									class="rounded-box border-base-300 bg-base-200/35 space-y-4 border p-4"
									use:enhance
								>
									<input type="hidden" name="key" value={row.key} />
									<label class="form-control">
										<div class="label pb-2">
											<span class="label-text text-xs font-medium">Suggested translation</span>
										</div>
										<textarea
											class="textarea textarea-bordered min-h-28 w-full leading-6"
											name="suggestion"
											placeholder="Write a better translation"
										></textarea>
									</label>
									<label class="form-control">
										<div class="label pb-2">
											<span class="label-text text-xs font-medium">Comment</span>
										</div>
										<textarea
											class="textarea textarea-bordered min-h-20 w-full leading-6"
											name="comment"
											placeholder="Why this wording is better (optional)"
										></textarea>
									</label>
									<button class="btn btn-secondary btn-sm mt-2 w-full gap-2" type="submit">
										<MessageSquare class="h-4 w-4" />
										<span>Submit suggestion</span>
									</button>
								</form>
							{:else if data.isAdmin}
								<div
									class="rounded-box border-base-300 bg-base-200/35 flex min-h-28 flex-col justify-between gap-3 border p-4"
								>
									<div class="text-base-content/70 flex items-start gap-2 text-sm leading-6">
										<BadgeInfo class="mt-0.5 h-4 w-4 shrink-0" />
										<span>
											Admins edit translations directly here. Accepted suggestions from the review
											queue also update this value automatically.
										</span>
									</div>
									<div class="badge badge-outline">Direct edit mode</div>
								</div>
							{:else}
								<div
									class="rounded-box border-base-300 bg-base-200/35 flex min-h-28 items-start gap-2 border p-4 text-sm"
								>
									<BadgeInfo class="text-base-content/60 mt-0.5 h-4 w-4 shrink-0" />
									<span class="text-base-content/60">
										Sign in as a non-banned user to submit a suggestion and comment.
									</span>
								</div>
							{/if}
						</section>
					</div>
				</article>
			{/each}

			{#if remainingRows > 0}
				<button
					class="btn btn-outline w-full gap-2"
					type="button"
					onclick={() => {
						visibleCount += LOAD_STEP;
					}}
				>
					<ChevronDown class="h-4 w-4" />
					<span>Load {Math.min(LOAD_STEP, remainingRows)} more rows</span>
				</button>
			{/if}
		</div>
	</div>
</section>
