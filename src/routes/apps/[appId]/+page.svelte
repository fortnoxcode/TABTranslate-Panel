<script lang="ts">
	import { CloudUpload, Languages, ListTodo } from 'svelte-lucide';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form?: ActionData } = $props();
</script>

<div class="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
	<section
		class="grid gap-4 {data.isAdmin
			? 'sm:grid-cols-3 xl:grid-cols-1'
			: 'sm:grid-cols-2 xl:grid-cols-2'}"
	>
		<div class="stat bg-base-100 rounded-box border-base-300 border shadow-sm">
			<div class="stat-title">Rows</div>
			<div class="text-primary/70 stat-figure">
				<ListTodo class="h-5 w-5" />
			</div>
			<div class="stat-value text-primary">{data.stats.rows}</div>
		</div>
		<div class="stat bg-base-100 rounded-box border-base-300 border shadow-sm">
			<div class="stat-title">Languages</div>
			<div class="text-secondary/70 stat-figure">
				<Languages class="h-5 w-5" />
			</div>
			<div class="stat-value text-secondary">{data.stats.languages}</div>
		</div>
		{#if data.isAdmin}
			<div class="stat bg-base-100 rounded-box border-base-300 border shadow-sm">
				<div class="stat-title">Pending submits</div>
				<div class="text-accent/70 stat-figure">
					<CloudUpload class="h-5 w-5" />
				</div>
				<div class="stat-value text-accent">{data.stats.pending}</div>
			</div>
		{/if}
	</section>

	{#if data.isAdmin}
		<section class="card bg-base-100 border-base-300 border shadow-sm">
			<div class="card-body">
				<div class="flex items-center gap-3">
					<div class="bg-primary/10 text-primary rounded-box grid h-11 w-11 place-items-center">
						<CloudUpload class="h-5 w-5" />
					</div>
					<h2 class="card-title text-2xl">Project setup</h2>
				</div>

				{#if data.project.sourceFileName}
					<div class="alert mt-4">
						<span>Current source file: {data.project.sourceFileName}</span>
					</div>
				{/if}

				{#if form?.csvError}
					<div class="alert alert-error mt-4"><span>{form.csvError}</span></div>
				{/if}

				{#if form?.replaceSuccess}
					<div class="alert alert-success mt-4">
						<span>Project fully replaced from the uploaded CSV.</span>
					</div>
				{/if}

				{#if form?.mergeSuccess}
					<div class="alert alert-success mt-4">
						<span>
							CSV merged. Added {form.mergeSummary?.newKeys ?? 0} new keys and updated
							{form.mergeSummary?.updatedKeys ?? 0} existing keys.
						</span>
					</div>
				{/if}

				<form class="mt-5 space-y-6" method="POST" enctype="multipart/form-data">
					<label class="form-control w-full">
						<input
							class="file-input file-input-bordered w-full"
							type="file"
							name="csv"
							accept=".csv,text/csv"
						/>
					</label>

					<div class="mt-4 grid gap-3">
						<button class="btn btn-primary w-full gap-2" type="submit" formaction="?/mergeCsv">
							<CloudUpload class="h-4 w-4" />
							<span>Merge CSV</span>
						</button>

						<button class="btn btn-warning w-full gap-2" type="submit" formaction="?/replaceCsv">
							<CloudUpload class="h-4 w-4" />
							<span>Replace CSV</span>
						</button>
					</div>
				</form>
			</div>
		</section>
	{/if}
</div>
