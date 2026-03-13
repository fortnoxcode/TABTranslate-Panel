<script lang="ts">
	import { FilePenLine, GitMerge, Sparkles, TriangleAlert } from 'svelte-lucide';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const COLLAPSE_THRESHOLD = 10;

	function shouldCollapse(items: string[]) {
		return items.length > COLLAPSE_THRESHOLD;
	}
</script>

<section class="card bg-base-100 border-base-300 border shadow-sm">
	<div class="card-body">
		<h2 class="card-title text-2xl">History</h2>
		<p class="text-base-content/60">
			Approved suggestions and project CSV changes are tracked here in one timeline.
		</p>

		{#if data.events.length === 0}
			<div class="rounded-box border-base-300 text-base-content/60 border border-dashed p-6">
				No approved suggestions yet.
			</div>
		{:else}
			<ul class="timeline timeline-vertical mt-4">
				{#each data.events as event, index (event)}
					<li>
						{#if index > 0}
							<hr />
						{/if}
						<div class="timeline-start text-base-content/60 text-sm">
							{new Date(event.time).toLocaleString()}
						</div>
						<div
							class="timeline-middle {event.type === 'project_replace'
								? 'text-error'
								: event.type === 'project_merge'
									? 'text-warning'
									: 'text-success'}"
						>
							{#if event.type === 'project_replace'}
								<TriangleAlert class="h-5 w-5" />
							{:else if event.type === 'project_merge'}
								<GitMerge class="h-5 w-5" />
							{:else}
								<Sparkles class="h-5 w-5" />
							{/if}
						</div>
						<div class="timeline-end timeline-box">
							<div class="mb-2 flex flex-wrap items-center gap-2">
								<span
									class="badge {event.badge === 'BREAKING'
										? 'badge-error'
										: event.badge === 'Update'
											? 'badge-warning'
											: 'badge-success'}"
								>
									{event.badge}
								</span>
							</div>

							{#if event.type === 'suggestion'}
								<strong>{event.userName}</strong> suggested
								<a class="link link-primary" href={event.href}>{event.key}/{event.language}</a>
							{:else if event.type === 'project_replace'}
								<div class="flex items-start gap-2">
									<FilePenLine class="mt-0.5 h-4 w-4 shrink-0" />
									<div>
										<div class="font-semibold">Project replaced</div>
										<div class="text-base-content/70 text-sm">
											The full project was replaced from <code>{event.fileName}</code>.
										</div>
									</div>
								</div>
							{:else}
								<div class="flex items-start gap-2">
									<GitMerge class="mt-0.5 h-4 w-4 shrink-0" />
									<div class="space-y-2">
										<div>
											<div class="font-semibold">Project merged</div>
											<div class="text-base-content/70 text-sm">
												Merged changes from <code>{event.fileName}</code>.
											</div>
										</div>

										<div class="space-y-3 text-sm">
											<div>
												<strong>New keys:</strong>
												{#if event.newKeys.length === 0}
													<div class="text-base-content/60 mt-1">none</div>
												{:else if shouldCollapse(event.newKeys)}
													<div
														class="collapse-arrow bg-base-200/60 border-base-300 collapse mt-2 border"
													>
														<input type="checkbox" />
														<div class="collapse-title py-3 text-sm font-medium">
															Show {event.newKeys.length} keys
														</div>
														<div class="collapse-content">
															<ul class="space-y-1 pb-1">
																{#each event.newKeys as key}
																	<li class="break-all font-mono text-xs">{key}</li>
																{/each}
															</ul>
														</div>
													</div>
												{:else}
													<ul class="mt-2 space-y-1">
														{#each event.newKeys as key}
															<li class="break-all font-mono text-xs">{key}</li>
														{/each}
													</ul>
												{/if}
											</div>
											<div>
												<strong>Updated keys:</strong>
												{#if event.updatedKeys.length === 0}
													<div class="text-base-content/60 mt-1">none</div>
												{:else if shouldCollapse(event.updatedKeys)}
													<div
														class="collapse-arrow bg-base-200/60 border-base-300 collapse mt-2 border"
													>
														<input type="checkbox" />
														<div class="collapse-title py-3 text-sm font-medium">
															Show {event.updatedKeys.length} keys
														</div>
														<div class="collapse-content">
															<ul class="space-y-1 pb-1">
																{#each event.updatedKeys as key}
																	<li class="break-all font-mono text-xs">{key}</li>
																{/each}
															</ul>
														</div>
													</div>
												{:else}
													<ul class="mt-2 space-y-1">
														{#each event.updatedKeys as key}
															<li class="break-all font-mono text-xs">{key}</li>
														{/each}
													</ul>
												{/if}
											</div>
										</div>
									</div>
								</div>
							{/if}
						</div>
						{#if index < data.events.length - 1}
							<hr />
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
