<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<section class="card bg-base-100 border-base-300 border shadow-sm">
	<div class="card-body">
		<h2 class="card-title text-2xl">Contributors</h2>
		<p class="text-base-content/60">Accepted suggestions count toward the leaderboard.</p>

		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>User</th>
						<th>Accepted suggestions</th>
					</tr>
				</thead>
				<tbody>
					{#if data.contributors.length === 0}
						<tr>
							<td colspan="2" class="text-base-content/60">No accepted suggestions yet.</td>
						</tr>
					{:else}
						{#each data.contributors as contributor}
							<tr>
								<td>
									<div class="flex items-center gap-3">
										<div class="avatar">
											<div class="bg-base-300 w-10 rounded-full">
												{#if contributor.user && !contributor.user.anonymousContributions && contributor.user.avatar}
													<img src={contributor.user.avatar} alt={contributor.user.name} />
												{:else if contributor.user && !contributor.user.anonymousContributions}
													<div class="grid h-full place-items-center text-sm font-bold">
														{contributor.user.name.slice(0, 1).toUpperCase()}
													</div>
												{:else if contributor.user?.anonymousContributions}
													<div class="grid h-full place-items-center text-sm font-bold">A</div>
												{:else}
													<div class="grid h-full place-items-center text-sm font-bold">D</div>
												{/if}
											</div>
										</div>
										<div class="font-medium">
											{contributor.user
												? contributor.user.anonymousContributions
													? 'Anon'
													: contributor.user.name
												: '[deleted]'}
										</div>
									</div>
								</td>
								<td>{contributor.count}</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</section>
