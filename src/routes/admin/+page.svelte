<script lang="ts">
	import {
		ArrowRight,
		CirclePlus,
		Heading1,
		LayoutDashboard,
		MessageSquareWarning,
		Palette,
		Shield,
		ShieldBan,
		Trash2,
		User,
		Users
	} from 'svelte-lucide';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form?: ActionData } = $props();
	let previewTheme = $state<PageData['currentTheme']>(data.currentTheme);

	function formatUsername(name: string) {
		return name.startsWith('@') ? name : `@${name}`;
	}

	function handleThemePreview(event: Event) {
		const nextTheme = (event.currentTarget as HTMLSelectElement).value as PageData['currentTheme'];
		previewTheme = nextTheme;

		document.getElementById('app-theme-root')?.setAttribute('data-theme', nextTheme);
	}
</script>

<div class="grid gap-6 xl:grid-cols-[minmax(26rem,0.95fr)_1.05fr]">
	<div class="space-y-6">
		<section class="card bg-base-100 border-base-300 border shadow-sm">
			<div class="card-body gap-6">
				<div class="flex items-start gap-3">
					<div
						class="bg-primary/10 text-primary rounded-box grid h-12 w-12 shrink-0 place-items-center"
					>
						<LayoutDashboard class="h-6 w-6" />
					</div>
					<div class="space-y-2">
						<h1 class="card-title text-2xl leading-tight">Admin panel</h1>
						<p class="text-base-content/60">
							Create projects and manage access for the entire translation workspace.
						</p>
					</div>
				</div>

				{#if form?.createError}
					<div class="alert alert-error"><span>{form.createError}</span></div>
				{/if}

				<form method="POST" action="?/createProject" class="space-y-4">
					<div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
						<label class="form-control">
							<div class="label">
								<span class="label-text">Project name</span>
							</div>
							<input
								class="input input-bordered"
								type="text"
								name="name"
								placeholder="My game UI"
							/>
						</label>

						<label class="form-control">
							<div class="label">
								<span class="label-text">Visibility</span>
							</div>
							<select class="select select-bordered" name="visibility">
								<option value="public">Public</option>
								<option value="admins">Admins only</option>
							</select>
						</label>
					</div>

					<button class="btn btn-primary w-full gap-2" type="submit">
						<CirclePlus class="h-4 w-4" />
						<span>Create app</span>
					</button>
				</form>

				<div class="divider">Projects</div>

				<div class="space-y-3">
					{#if data.projects.length === 0}
						<p class="text-base-content/60">No apps yet.</p>
					{:else}
						{#each data.projects as project}
							<a
								class="rounded-box border-base-300 hover:bg-base-200/60 flex flex-col gap-3 border px-4 py-4 transition sm:flex-row sm:items-center sm:justify-between"
								href={`/apps/${project.id}`}
							>
								<div class="min-w-0">
									<div class="truncate font-semibold">{project.name}</div>
									<div class="text-base-content/60 text-sm sm:whitespace-nowrap">
										{project.visibility} • {project.languages.length || 0} languages
									</div>
								</div>
								<span class="btn btn-ghost btn-sm gap-2 self-start sm:self-auto">
									<span>Open</span>
									<ArrowRight class="h-4 w-4" />
								</span>
							</a>
						{/each}
					{/if}
				</div>
			</div>
		</section>

		<section class="card bg-base-100 border-base-300 border shadow-sm">
			<div class="card-body gap-5">
				<div class="flex items-start gap-3">
					<div
						class="bg-accent/10 text-accent rounded-box grid h-11 w-11 shrink-0 place-items-center"
					>
						<Palette class="h-5 w-5" />
					</div>
					<div class="min-w-0 space-y-1">
						<h2 class="card-title text-xl leading-tight">Global theme</h2>
						<p class="text-base-content/60 text-sm leading-relaxed">
							Preview a daisyUI theme instantly, then apply it to save the change for every user.
						</p>
					</div>
				</div>

				<div class="grid gap-3 sm:grid-cols-2">
					<div class="rounded-box bg-base-200/60 border-base-300 border p-3">
						<div class="text-base-content/60 text-xs font-medium uppercase tracking-wide">
							Saved theme
						</div>
						<div class="mt-2">
							<span class="badge badge-outline badge-lg">{data.currentTheme}</span>
						</div>
					</div>
					<div class="rounded-box bg-base-200/60 border-base-300 border p-3">
						<div class="text-base-content/60 text-xs font-medium uppercase tracking-wide">
							Preview
						</div>
						<div class="mt-2 flex items-center gap-2">
							<span class="badge badge-primary badge-lg">{previewTheme}</span>
							{#if previewTheme !== data.currentTheme}
								<span class="badge badge-warning badge-outline">Unsaved</span>
							{/if}
						</div>
					</div>
				</div>

				{#if form?.themeError}
					<div class="alert alert-error"><span>{form.themeError}</span></div>
				{/if}
				{#if form?.themeSuccess}
					<div class="alert alert-success"><span>Theme updated for all users</span></div>
				{/if}
				{#if previewTheme !== data.currentTheme}
					<div class="alert alert-warning">
						<span>This is only a preview. Click Apply theme to save it. Reload resets it.</span>
					</div>
				{/if}

				<div class="rounded-box bg-base-200/35 border-base-300 border p-4">
					<form method="POST" action="?/setTheme" class="space-y-4">
						<label class="form-control">
							<div class="label pb-2">
								<span class="label-text font-medium">Theme</span>
							</div>
							<select
								class="select select-bordered w-full"
								name="theme"
								bind:value={previewTheme}
								onchange={handleThemePreview}
							>
								{#each data.availableThemes as theme}
									<option value={theme}>{theme}</option>
								{/each}
							</select>
						</label>

						<button
							class="btn btn-outline mt-2 w-full"
							type="submit"
							disabled={previewTheme === data.currentTheme}
						>
							Apply theme
						</button>
					</form>
				</div>
			</div>
		</section>

		<section class="card bg-base-100 border-base-300 border shadow-sm">
			<div class="card-body gap-4">
				<div class="flex items-start gap-3">
					<div class="bg-info/10 text-info rounded-box grid h-11 w-11 shrink-0 place-items-center">
						<Heading1 class="h-5 w-5" />
					</div>
					<div class="min-w-0 space-y-1">
						<h2 class="card-title text-xl leading-tight">App title</h2>
						<p class="text-base-content/60 text-sm leading-relaxed">
							This title is used in the navbar and as the HTML page title for all routes.
						</p>
					</div>
				</div>

				<div class="rounded-box bg-base-200/60 border-base-300 border p-3">
					<div class="text-base-content/60 text-xs font-medium uppercase tracking-wide">
						Current title
					</div>
					<div class="mt-2 font-semibold">{data.currentAppTitle}</div>
				</div>

				{#if form?.titleError}
					<div class="alert alert-error"><span>{form.titleError}</span></div>
				{/if}
				{#if form?.titleSuccess}
					<div class="alert alert-success"><span>App title updated</span></div>
				{/if}

				<div class="rounded-box bg-base-200/35 border-base-300 border p-4">
					<form method="POST" action="?/setAppTitle" class="space-y-4">
						<label class="form-control">
							<div class="label pb-2">
								<span class="label-text font-medium">Navbar title</span>
							</div>
							<input
								class="input input-bordered w-full"
								type="text"
								name="appTitle"
								value={data.currentAppTitle}
								placeholder="TABTranslate Panel"
							/>
						</label>

						<button class="btn btn-outline mt-2 w-full" type="submit">Save title</button>
					</form>
				</div>
			</div>
		</section>

		<section class="card bg-base-100 border-base-300 border shadow-sm">
			<div class="card-body gap-4">
				<div class="flex items-start gap-3">
					<div
						class="bg-warning/10 text-warning rounded-box grid h-11 w-11 shrink-0 place-items-center"
					>
						<MessageSquareWarning class="h-5 w-5" />
					</div>
					<div class="min-w-0 space-y-1">
						<h2 class="card-title text-xl leading-tight">Submission limit</h2>
						<p class="text-base-content/60 text-sm leading-relaxed">
							Limit how many suggestions one user can submit within a rolling 1-hour window.
						</p>
					</div>
				</div>

				<div class="rounded-box bg-base-200/60 border-base-300 border p-3">
					<div class="text-base-content/60 text-xs font-medium uppercase tracking-wide">
						Current limit
					</div>
					<div class="mt-2">
						<span class="badge badge-outline badge-lg">{data.submissionRateLimit} / hour</span>
					</div>
				</div>

				{#if form?.limitError}
					<div class="alert alert-error"><span>{form.limitError}</span></div>
				{/if}
				{#if form?.limitSuccess}
					<div class="alert alert-success"><span>Submission limit updated</span></div>
				{/if}

				<div class="rounded-box bg-base-200/35 border-base-300 border p-4">
					<form method="POST" action="?/setSubmissionLimit" class="space-y-4">
						<label class="form-control">
							<div class="label pb-2">
								<span class="label-text font-medium">Suggestions per hour</span>
							</div>
							<input
								class="input input-bordered w-full"
								type="number"
								name="submissionRateLimit"
								min="0"
								step="1"
								value={data.submissionRateLimit}
							/>
						</label>

						<button class="btn btn-outline w-full" type="submit">Save limit</button>
					</form>
				</div>
			</div>
		</section>
	</div>

	<section class="card bg-base-100 border-base-300 self-start border shadow-sm">
		<div class="card-body justify-start gap-4">
			<div class="flex items-center gap-3">
				<div class="bg-secondary/10 text-secondary rounded-box grid h-11 w-11 place-items-center">
					<Users class="h-5 w-5" />
				</div>
				<h2 class="card-title text-2xl">Users</h2>
			</div>
			<p class="text-base-content/60">
				The first account becomes admin automatically. Everyone else starts as editor.
			</p>
			{#if form?.userError || form?.roleError}
				<div class="alert alert-error"><span>{form.userError || form?.roleError}</span></div>
			{/if}

			<div class="overflow-x-auto">
				<table class="table">
					<thead>
						<tr>
							<th>User</th>
							<th>Role</th>
							<th>Privacy</th>
							<th>Actions</th>
						</tr>
					</thead>
					<tbody>
						{#each data.users as user (user)}
							<tr>
								<td>
									<div class="flex items-center gap-3">
										<div class="avatar">
											<div class="bg-base-300 text-base-content w-10 rounded-full">
												{#if user.avatar}
													<img src={user.avatar} alt={user.name} />
												{:else}
													<div class="grid h-full place-items-center text-sm font-bold">
														{user.name.slice(0, 1).toUpperCase()}
													</div>
												{/if}
											</div>
										</div>
										<div>
											<div class="font-medium">{formatUsername(user.name)}</div>
										</div>
									</div>
								</td>
								<td>
									<span class="badge badge-outline">{user.role}</span>
								</td>
								<td>{user.anonymousContributions ? 'Anon' : 'Visible'}</td>
								<td>
									<div class="flex flex-col items-stretch gap-2">
										<form method="POST" action="?/setRole">
											<input type="hidden" name="userId" value={user.id} />
											<input type="hidden" name="role" value="editor" />
											<button class="btn btn-xs w-full gap-2" type="submit">
												<User class="h-3.5 w-3.5" />
												<span>Make editor</span>
											</button>
										</form>
										<form method="POST" action="?/setRole">
											<input type="hidden" name="userId" value={user.id} />
											<input type="hidden" name="role" value="admin" />
											<button class="btn btn-secondary btn-xs w-full gap-2" type="submit">
												<Shield class="h-3.5 w-3.5" />
												Make admin
											</button>
										</form>
										<form method="POST" action="?/setRole">
											<input type="hidden" name="userId" value={user.id} />
											<input type="hidden" name="role" value="banned" />
											<button class="btn btn-error btn-xs w-full gap-2" type="submit">
												<ShieldBan class="h-3.5 w-3.5" />
												<span>Ban</span>
											</button>
										</form>
										{#if user.id === data.currentUser?.id}
											<button class="btn btn-disabled btn-xs w-full gap-2" type="button">
												<Trash2 class="h-3.5 w-3.5" />
												<span>Use profile</span>
											</button>
										{:else}
											<form
												method="POST"
												action="?/deleteUser"
												onsubmit={(event) => {
													if (!confirm(`Delete ${user.name}?`)) {
														event.preventDefault();
													}
												}}
											>
												<input type="hidden" name="userId" value={user.id} />
												<button class="btn btn-outline btn-xs w-full gap-2" type="submit">
													<Trash2 class="h-3.5 w-3.5" />
													<span>Delete</span>
												</button>
											</form>
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	</section>
</div>
