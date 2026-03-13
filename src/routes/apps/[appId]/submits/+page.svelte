<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form?: ActionData } = $props();

	function isPending(status: string) {
		return status === 'pending';
	}
</script>

<section class="card bg-base-100 border-base-300 border shadow-sm">
	<div class="card-body">
		<div class="mb-3">
			<h2 class="card-title text-2xl">Submits</h2>
			<p class="text-base-content/60">
				Accepting a suggestion applies its text to the project immediately. You can change status
				later.
			</p>
		</div>

		{#if form?.submitError}
			<div class="alert alert-error mb-3"><span>{form.submitError}</span></div>
		{/if}

		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>When</th>
						<th>User</th>
						<th>Key</th>
						<th>Language</th>
						<th>Suggestion</th>
						<th>Comment</th>
						<th>Status</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#if data.submissions.length === 0}
						<tr>
							<td colspan="8" class="text-base-content/60">No submissions yet.</td>
						</tr>
					{:else}
						<tr class="bg-base-200/40">
							<td colspan="8" class="py-3">
								<div class="flex items-center gap-3">
									<span class="badge badge-warning badge-outline">Pending</span>
									<div class="divider my-0 grow"></div>
								</div>
							</td>
						</tr>
						{#each data.submissions.filter( (submission) => isPending(submission.status) ) as submission}
							<tr>
								<td class="whitespace-nowrap text-xs"
									>{new Date(submission.createdAt).toLocaleString()}</td
								>
								<td>{submission.authorName}</td>
								<td class="font-mono text-xs">{submission.key}</td>
								<td>{submission.language}</td>
								<td class="max-w-xs whitespace-pre-wrap">{submission.suggestion}</td>
								<td class="text-base-content/70 max-w-xs whitespace-pre-wrap text-sm">
									{submission.comment || '—'}
								</td>
								<td>
									<span class="badge badge-outline">{submission.status}</span>
								</td>
								<td>
									<div class="flex flex-wrap gap-2">
										<form method="POST" action="?/setStatus">
											<input type="hidden" name="submissionId" value={submission.id} />
											<input type="hidden" name="status" value="accepted" />
											<button class="btn btn-success btn-xs" type="submit">Accept</button>
										</form>
										<form method="POST" action="?/setStatus">
											<input type="hidden" name="submissionId" value={submission.id} />
											<input type="hidden" name="status" value="declined" />
											<button class="btn btn-error btn-xs" type="submit">Decline</button>
										</form>
										<form method="POST" action="?/setStatus">
											<input type="hidden" name="submissionId" value={submission.id} />
											<input type="hidden" name="status" value="pending" />
											<button class="btn btn-ghost btn-xs" type="submit">Reset</button>
										</form>
									</div>
								</td>
							</tr>
						{/each}
						{#if data.submissions.some((submission) => !isPending(submission.status))}
							<tr class="bg-base-200/40">
								<td colspan="8" class="py-3">
									<div class="flex items-center gap-3">
										<span class="badge badge-outline">Other statuses</span>
										<div class="divider my-0 grow"></div>
									</div>
								</td>
							</tr>
							{#each data.submissions.filter((submission) => !isPending(submission.status)) as submission}
								<tr>
									<td class="whitespace-nowrap text-xs"
										>{new Date(submission.createdAt).toLocaleString()}</td
									>
									<td>{submission.authorName}</td>
									<td class="font-mono text-xs">{submission.key}</td>
									<td>{submission.language}</td>
									<td class="max-w-xs whitespace-pre-wrap">{submission.suggestion}</td>
									<td class="text-base-content/70 max-w-xs whitespace-pre-wrap text-sm">
										{submission.comment || '—'}
									</td>
									<td>
										<span class="badge badge-outline">{submission.status}</span>
									</td>
									<td>
										<div class="flex flex-wrap gap-2">
											<form method="POST" action="?/setStatus">
												<input type="hidden" name="submissionId" value={submission.id} />
												<input type="hidden" name="status" value="accepted" />
												<button class="btn btn-success btn-xs" type="submit">Accept</button>
											</form>
											<form method="POST" action="?/setStatus">
												<input type="hidden" name="submissionId" value={submission.id} />
												<input type="hidden" name="status" value="declined" />
												<button class="btn btn-error btn-xs" type="submit">Decline</button>
											</form>
											<form method="POST" action="?/setStatus">
												<input type="hidden" name="submissionId" value={submission.id} />
												<input type="hidden" name="status" value="pending" />
												<button class="btn btn-ghost btn-xs" type="submit">Reset</button>
											</form>
										</div>
									</td>
								</tr>
							{/each}
						{/if}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</section>
