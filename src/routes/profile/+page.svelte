<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form?: ActionData } = $props();

	function formatUsername(name: string) {
		return name.startsWith('@') ? name : `@${name}`;
	}
</script>

<div class="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
	<section class="card bg-base-100 border-base-300 border shadow-sm">
		<div class="card-body">
			<div class="flex items-center gap-4">
				<div class="avatar">
					<div class="bg-base-300 w-16 rounded-full">
						{#if data.currentUser.avatar}
							<img src={data.currentUser.avatar} alt={data.currentUser.name} />
						{:else}
							<div class="grid h-full place-items-center text-xl font-bold">
								{data.currentUser.name.slice(0, 1).toUpperCase()}
							</div>
						{/if}
					</div>
				</div>

				<div>
					<h1 class="text-2xl font-bold">{formatUsername(data.currentUser.name)}</h1>
					<span class="badge badge-outline mt-2">{data.currentUser.role}</span>
				</div>
			</div>

			{#if form?.saved}
				<div class="alert alert-success mt-4"><span>Profile updated</span></div>
			{/if}
			{#if form?.deleteError}
				<div class="alert alert-error mt-4"><span>{form.deleteError}</span></div>
			{/if}

			<form method="POST" action="?/updatePrivacy" class="mt-5 space-y-4">
				<div class="rounded-box bg-base-200/50 border-base-300 border p-4">
					<label class="flex cursor-pointer items-start gap-3">
						<input
							class="checkbox checkbox-primary mt-0.5"
							type="checkbox"
							name="anonymousContributions"
							checked={data.currentUser.anonymousContributions}
						/>
						<div class="space-y-1">
							<div class="font-medium leading-tight">Make my contributions anonymous</div>
							<p class="text-base-content/60 text-sm leading-relaxed">
								Accepted suggestions will show your name as <strong>Anon</strong> in project contributor
								lists.
							</p>
						</div>
					</label>
				</div>
				<button class="btn btn-primary w-full" type="submit">Save profile</button>
			</form>

			<div class="border-base-300 mt-6 border-t pt-6">
				<div class="rounded-box border-error/30 bg-error/8 space-y-4 border p-4">
					<div>
						<h2 class="font-semibold">Delete profile</h2>
						<p class="text-base-content/70 mt-1 text-sm leading-relaxed">
							This removes your app profile and signs you out. Existing submissions stay in place
							and will show <strong>[deleted]</strong>.
						</p>
					</div>

					<form
						method="POST"
						action="?/deleteProfile"
						onsubmit={(event) => {
							if (!confirm('Delete your profile? This will sign you out immediately.')) {
								event.preventDefault();
							}
						}}
					>
						<input type="hidden" name="redirectTo" value="/" />
						<button class="btn btn-error w-full" type="submit">Delete profile</button>
					</form>
				</div>
			</div>
		</div>
	</section>

	<section class="card bg-base-100 border-base-300 border shadow-sm">
		<div class="card-body">
			<h2 class="card-title text-2xl">My submissions</h2>
			<div class="overflow-x-auto">
				<table class="table">
					<thead>
						<tr>
							<th>App</th>
							<th>Key</th>
							<th>Language</th>
							<th>Status</th>
							<th>Suggestion</th>
						</tr>
					</thead>
					<tbody>
						{#if data.submissions.length === 0}
							<tr>
								<td colspan="5" class="text-base-content/60">No submissions yet.</td>
							</tr>
						{:else}
							{#each data.submissions as submission}
								<tr>
									<td>{submission.projectName}</td>
									<td>{submission.key}</td>
									<td>{submission.language}</td>
									<td>
										<span class="badge badge-outline">{submission.status}</span>
									</td>
									<td class="max-w-xs truncate">{submission.suggestion}</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</table>
			</div>
		</div>
	</section>
</div>
