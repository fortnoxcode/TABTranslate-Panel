import { randomUUID } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import Redis from 'ioredis';
import type { Session } from '@auth/sveltekit';

export type AppRole = 'editor' | 'admin' | 'banned';
export type ProjectVisibility = 'public' | 'admins';
export type SubmissionStatus = 'pending' | 'accepted' | 'declined';

export const DEFAULT_DAISYUI_THEME = 'sunset';
export const DELETED_USER_LABEL = '[deleted]';
export const DEFAULT_SUBMISSIONS_PER_HOUR_LIMIT = 100;
export const DEFAULT_APP_TITLE = 'TABTranslate Panel';
export const DAISYUI_THEMES = [
	'light',
	'dark',
	'cupcake',
	'bumblebee',
	'emerald',
	'corporate',
	'synthwave',
	'retro',
	'cyberpunk',
	'valentine',
	'halloween',
	'garden',
	'forest',
	'aqua',
	'lofi',
	'pastel',
	'fantasy',
	'wireframe',
	'black',
	'luxury',
	'dracula',
	'cmyk',
	'autumn',
	'business',
	'acid',
	'lemonade',
	'night',
	'coffee',
	'winter',
	'dim',
	'nord',
	'sunset',
	'caramellatte',
	'abyss',
	'silk'
] as const;

export interface AppUser {
	id: string;
	name: string;
	avatar: string;
	role: AppRole;
	anonymousContributions: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface TranslationRow {
	key: string;
	values: Record<string, string>;
}

export interface TranslationProject {
	id: string;
	name: string;
	visibility: ProjectVisibility;
	languages: string[];
	primaryLanguage: string;
	rows: TranslationRow[];
	createdAt: string;
	updatedAt: string;
	sourceFileName: string | null;
}

export interface SubmissionRecord {
	id: string;
	appId: string;
	key: string;
	language: string;
	suggestion: string;
	comment: string;
	authorId: string;
	status: SubmissionStatus;
	createdAt: string;
	updatedAt: string;
}

export type ProjectEventType = 'project_replace' | 'project_merge';

export interface ProjectEventRecord {
	id: string;
	appId: string;
	type: ProjectEventType;
	fileName: string;
	newKeys: string[];
	updatedKeys: string[];
	createdAt: string;
}

interface AppSettings {
	appTitle: string;
	theme: (typeof DAISYUI_THEMES)[number];
	submissionsPerHourLimit: number;
}

interface TranslationAppDb {
	users: AppUser[];
	projects: TranslationProject[];
	submissions: SubmissionRecord[];
	projectEvents: ProjectEventRecord[];
	settings: AppSettings;
	deletedUserIds: string[];
}

const REDIS_KEY = env.APP_REDIS_KEY?.trim() || 'translation-app:data';
const STORAGE_VERSION = '2';
const STORAGE_KEYS = {
	version: `${REDIS_KEY}:schema-version`,
	settings: `${REDIS_KEY}:settings`,
	deletedUsers: `${REDIS_KEY}:deleted-users`,
	users: `${REDIS_KEY}:users`,
	projects: `${REDIS_KEY}:projects`,
	submissions: `${REDIS_KEY}:submissions`,
	projectEvents: `${REDIS_KEY}:project-events`
} as const;
const STORAGE_LOCK_KEYS = {
	users: `${REDIS_KEY}:lock:users`,
	settings: `${REDIS_KEY}:lock:settings`,
	submissions: `${REDIS_KEY}:lock:submissions`
} as const;
let storageReadyPromise: Promise<void> | null = null;

function createEmptyDb(): TranslationAppDb {
	return {
		users: [],
		projects: [],
		submissions: [],
		projectEvents: [],
		settings: {
			appTitle: DEFAULT_APP_TITLE,
			theme: DEFAULT_DAISYUI_THEME,
			submissionsPerHourLimit: DEFAULT_SUBMISSIONS_PER_HOUR_LIMIT
		},
		deletedUserIds: []
	};
}

function resolveAppRedisUrl() {
	if (env.APP_REDIS_URL?.trim()) {
		return withDefaultDb(env.APP_REDIS_URL.trim(), 1);
	}

	if (env.AUTH_REDIS_URL?.trim()) {
		return withDefaultDb(env.AUTH_REDIS_URL.trim(), 1);
	}

	return 'redis://127.0.0.1:6379/1';
}

function withDefaultDb(value: string, defaultDb: number) {
	const url = new URL(value);

	if (!url.pathname || url.pathname === '/') {
		url.pathname = `/${defaultDb}`;
	}

	return url.toString();
}

const redis = new Redis(resolveAppRedisUrl(), {
	lazyConnect: true
});

async function ensureRedisConnected() {
	if (redis.status === 'wait') {
		await redis.connect();
	}
}

async function ensureStorageReady() {
	await ensureRedisConnected();

	if (!storageReadyPromise) {
		storageReadyPromise = initializeStorage().catch((caught) => {
			storageReadyPromise = null;
			throw caught;
		});
	}

	await storageReadyPromise;
}

async function initializeStorage() {
	const version = await redis.get(STORAGE_KEYS.version);

	if (version === STORAGE_VERSION) {
		return;
	}

	const hasSplitStorage = await redis.exists(
		STORAGE_KEYS.settings,
		STORAGE_KEYS.deletedUsers,
		STORAGE_KEYS.users,
		STORAGE_KEYS.projects,
		STORAGE_KEYS.submissions,
		STORAGE_KEYS.projectEvents
	);

	if (hasSplitStorage > 0) {
		await redis.set(STORAGE_KEYS.version, STORAGE_VERSION);
		return;
	}

	const legacyRaw = await redis.get(REDIS_KEY);

	if (!legacyRaw) {
		await writeDbInternal(createEmptyDb());
		return;
	}

	try {
		await writeDbInternal(normalizeDb(JSON.parse(legacyRaw) as Partial<TranslationAppDb>));
	} catch {
		await writeDbInternal(createEmptyDb());
	}
}

export async function readDb() {
	await ensureStorageReady();
	return readDbInternal();
}

function normalizeDb(value: Partial<TranslationAppDb>) {
	return {
		users: Array.isArray(value.users) ? value.users : [],
		projects: Array.isArray(value.projects) ? value.projects : [],
		submissions: Array.isArray(value.submissions) ? value.submissions : [],
		projectEvents: Array.isArray(value.projectEvents) ? value.projectEvents : [],
		settings: normalizeSettings(value.settings),
		deletedUserIds: Array.isArray(value.deletedUserIds) ? value.deletedUserIds : []
	} satisfies TranslationAppDb;
}

function normalizeSettings(value: Partial<AppSettings> | undefined) {
	return {
		appTitle: normalizeAppTitle(value?.appTitle),
		theme: normalizeTheme(value?.theme),
		submissionsPerHourLimit: normalizeSubmissionRateLimit(value?.submissionsPerHourLimit)
	} satisfies AppSettings;
}

function normalizeAppTitle(value: string | undefined) {
	const title = value?.trim();
	return title || DEFAULT_APP_TITLE;
}

function normalizeTheme(theme: string | undefined) {
	if (theme && DAISYUI_THEMES.includes(theme as (typeof DAISYUI_THEMES)[number])) {
		return theme as (typeof DAISYUI_THEMES)[number];
	}

	return DEFAULT_DAISYUI_THEME;
}

function normalizeSubmissionRateLimit(value: number | undefined) {
	if (typeof value !== 'number' || !Number.isFinite(value)) {
		return DEFAULT_SUBMISSIONS_PER_HOUR_LIMIT;
	}

	return Math.max(0, Math.floor(value));
}

function parseStoredJson<T>(value: string) {
	try {
		return JSON.parse(value) as T;
	} catch {
		return null;
	}
}

function parseStoredCollection<T>(value: Record<string, string>) {
	return Object.values(value)
		.map((entry) => parseStoredJson<T>(entry))
		.filter((entry): entry is T => entry !== null);
}

async function readSettings() {
	const raw = await redis.get(STORAGE_KEYS.settings);

	return normalizeSettings(
		raw ? (parseStoredJson<Partial<AppSettings>>(raw) ?? undefined) : undefined
	);
}

async function writeSettings(settings: AppSettings) {
	await redis.set(STORAGE_KEYS.settings, JSON.stringify(settings));
}

async function readDeletedUserIds() {
	return await redis.smembers(STORAGE_KEYS.deletedUsers);
}

async function isDeletedUserId(userId: string) {
	return (await redis.sismember(STORAGE_KEYS.deletedUsers, userId)) === 1;
}

async function addDeletedUserId(userId: string) {
	await redis.sadd(STORAGE_KEYS.deletedUsers, userId);
}

async function readUsersCollection() {
	return parseStoredCollection<AppUser>(await redis.hgetall(STORAGE_KEYS.users));
}

async function readProjectsCollection() {
	return parseStoredCollection<TranslationProject>(await redis.hgetall(STORAGE_KEYS.projects));
}

async function readSubmissionsCollection() {
	return parseStoredCollection<SubmissionRecord>(await redis.hgetall(STORAGE_KEYS.submissions));
}

async function readProjectEventsCollection() {
	return parseStoredCollection<ProjectEventRecord>(await redis.hgetall(STORAGE_KEYS.projectEvents));
}

function toProjectSummary(project: TranslationProject): TranslationProject {
	return {
		...project,
		rows: []
	};
}

async function readUserById(userId: string) {
	const raw = await redis.hget(STORAGE_KEYS.users, userId);
	return raw ? parseStoredJson<AppUser>(raw) : null;
}

async function writeUserRecord(user: AppUser) {
	await redis.hset(STORAGE_KEYS.users, user.id, JSON.stringify(user));
}

async function deleteUserRecord(userId: string) {
	await redis.hdel(STORAGE_KEYS.users, userId);
}

async function readProjectById(projectId: string) {
	const raw = await redis.hget(STORAGE_KEYS.projects, projectId);
	return raw ? parseStoredJson<TranslationProject>(raw) : null;
}

async function writeProjectRecord(project: TranslationProject) {
	await redis.hset(STORAGE_KEYS.projects, project.id, JSON.stringify(project));
}

async function deleteProjectRecord(projectId: string) {
	await redis.hdel(STORAGE_KEYS.projects, projectId);
}

async function readSubmissionById(submissionId: string) {
	const raw = await redis.hget(STORAGE_KEYS.submissions, submissionId);
	return raw ? parseStoredJson<SubmissionRecord>(raw) : null;
}

async function writeSubmissionRecord(submission: SubmissionRecord) {
	await redis.hset(STORAGE_KEYS.submissions, submission.id, JSON.stringify(submission));
}

async function deleteSubmissionRecord(submissionId: string) {
	await redis.hdel(STORAGE_KEYS.submissions, submissionId);
}

async function writeProjectEventRecord(event: ProjectEventRecord) {
	await redis.hset(STORAGE_KEYS.projectEvents, event.id, JSON.stringify(event));
}

async function deleteProjectEventRecord(eventId: string) {
	await redis.hdel(STORAGE_KEYS.projectEvents, eventId);
}

async function withRedisLock<T>(lockKey: string, handler: () => Promise<T>) {
	const token = randomUUID();
	const maxAttempts = 100;

	for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
		const acquired = await redis.set(lockKey, token, 'PX', 5000, 'NX');

		if (acquired === 'OK') {
			try {
				return await handler();
			} finally {
				if ((await redis.get(lockKey)) === token) {
					await redis.del(lockKey);
				}
			}
		}

		await new Promise((resolve) => setTimeout(resolve, 50));
	}

	throw error(503, 'Could not acquire storage lock');
}

async function readDbInternal() {
	const [settings, deletedUserIds, users, projects, submissions, projectEvents] = await Promise.all(
		[
			readSettings(),
			readDeletedUserIds(),
			readUsersCollection(),
			readProjectsCollection(),
			readSubmissionsCollection(),
			readProjectEventsCollection()
		]
	);

	return normalizeDb({
		settings,
		deletedUserIds,
		users,
		projects,
		submissions,
		projectEvents
	});
}

function writeCollection(
	pipeline: ReturnType<typeof redis.pipeline>,
	key: string,
	items: Array<{ id: string }>
) {
	pipeline.del(key);

	if (items.length === 0) {
		return;
	}

	const payload = Object.fromEntries(items.map((item) => [item.id, JSON.stringify(item)]));
	pipeline.hset(key, payload);
}

async function writeDbInternal(db: TranslationAppDb) {
	const pipeline = redis.pipeline();

	pipeline.set(STORAGE_KEYS.version, STORAGE_VERSION);
	pipeline.set(STORAGE_KEYS.settings, JSON.stringify(db.settings));
	pipeline.del(STORAGE_KEYS.deletedUsers);
	if (db.deletedUserIds.length > 0) {
		pipeline.sadd(STORAGE_KEYS.deletedUsers, ...db.deletedUserIds);
	}
	writeCollection(pipeline, STORAGE_KEYS.users, db.users);
	writeCollection(pipeline, STORAGE_KEYS.projects, db.projects);
	writeCollection(pipeline, STORAGE_KEYS.submissions, db.submissions);
	writeCollection(pipeline, STORAGE_KEYS.projectEvents, db.projectEvents);

	await pipeline.exec();
}

export async function writeDb(db: TranslationAppDb) {
	await ensureStorageReady();
	await writeDbInternal(db);
}

export async function mutateDb<T>(updater: (db: TranslationAppDb) => T | Promise<T>) {
	const db = await readDb();
	const result = await updater(db);
	await writeDb(db);
	return result;
}

export async function getAppTheme() {
	await ensureStorageReady();
	return (await readSettings()).theme;
}

export async function updateAppTheme(theme: string) {
	const normalizedTheme = normalizeTheme(theme);

	if (normalizedTheme !== theme) {
		throw error(400, 'Invalid theme');
	}

	await ensureStorageReady();
	return withRedisLock(STORAGE_LOCK_KEYS.settings, async () => {
		const settings = await readSettings();
		settings.theme = normalizedTheme;
		await writeSettings(settings);

		return normalizedTheme;
	});
}

export async function getAppTitle() {
	await ensureStorageReady();
	return (await readSettings()).appTitle;
}

export async function updateAppTitle(title: string) {
	const normalizedTitle = normalizeAppTitle(title);

	if (normalizedTitle !== title.trim()) {
		throw error(400, 'App title is required');
	}

	await ensureStorageReady();
	return withRedisLock(STORAGE_LOCK_KEYS.settings, async () => {
		const settings = await readSettings();
		settings.appTitle = normalizedTitle;
		await writeSettings(settings);

		return normalizedTitle;
	});
}

export async function getSubmissionRateLimit() {
	await ensureStorageReady();
	return (await readSettings()).submissionsPerHourLimit;
}

export async function updateSubmissionRateLimit(limit: number) {
	const normalizedLimit = normalizeSubmissionRateLimit(limit);

	if (!Number.isFinite(limit) || normalizedLimit !== limit) {
		throw error(400, 'Invalid submission limit');
	}

	await ensureStorageReady();
	return withRedisLock(STORAGE_LOCK_KEYS.settings, async () => {
		const settings = await readSettings();
		settings.submissionsPerHourLimit = normalizedLimit;
		await writeSettings(settings);

		return normalizedLimit;
	});
}

function normalizeDisplayName(identity: Session['user']) {
	return identity?.name?.trim() || 'Unknown user';
}

function getSessionIdentity(session: Session | null) {
	const user = session?.user;
	const id = user?.id ?? null;

	if (!user || !id) {
		return null;
	}

	return {
		id,
		name: normalizeDisplayName(user),
		avatar: user.image ?? ''
	};
}

export async function syncCurrentUser(session: Session | null) {
	const identity = getSessionIdentity(session);

	if (!identity) {
		return null;
	}

	await ensureStorageReady();
	if (await isDeletedUserId(identity.id)) {
		return null;
	}

	return withRedisLock(STORAGE_LOCK_KEYS.users, async () => {
		if (await isDeletedUserId(identity.id)) {
			return null;
		}

		const now = new Date().toISOString();
		let user = await readUserById(identity.id);

		if (!user) {
			const existingUsers = await readUsersCollection();
			user = {
				id: identity.id,
				name: identity.name,
				avatar: identity.avatar,
				role: existingUsers.length === 0 ? 'admin' : 'editor',
				anonymousContributions: false,
				createdAt: now,
				updatedAt: now
			};
			await writeUserRecord(user);
			return user;
		}

		user.name = identity.name;
		user.avatar = identity.avatar;
		user.updatedAt = now;
		await writeUserRecord(user);

		return user;
	});
}

export function canManagePlatform(user: AppUser | null) {
	return user?.role === 'admin';
}

export function canSubmitTranslations(user: AppUser | null) {
	return !!user && user.role !== 'banned';
}

export async function getVisibleProjects(user: AppUser | null) {
	if (user?.role === 'banned') {
		return [];
	}

	await ensureStorageReady();

	return (await readProjectsCollection())
		.filter((project) => project.visibility === 'public' || user?.role === 'admin')
		.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
		.map(toProjectSummary);
}

export async function getProjectByIdOrThrow(projectId: string) {
	await ensureStorageReady();
	const project = await readProjectById(projectId);

	if (!project) {
		throw error(404, 'Project not found');
	}

	return { project };
}

export function assertProjectAccess(project: TranslationProject, user: AppUser | null) {
	if (project.visibility === 'admins' && user?.role !== 'admin') {
		throw error(403, 'Admin-only project');
	}

	if (user?.role === 'banned') {
		throw error(403, 'Banned users cannot access translation projects');
	}
}

export function assertAdmin(user: AppUser | null): asserts user is AppUser {
	if (!canManagePlatform(user)) {
		throw error(403, 'Admin access required');
	}
}

export function assertEditor(user: AppUser | null): asserts user is AppUser {
	if (!canSubmitTranslations(user)) {
		throw error(403, 'You need an editor account to do that');
	}
}

export function rowAnchorId(key: string) {
	return `row-${key.toLowerCase().replace(/[^a-z0-9_-]+/gi, '-')}`;
}

export function parseGodotCsv(source: string) {
	const rows = parseCsvRows(source);

	if (rows.length < 2) {
		throw error(400, 'CSV file must include a header and at least one row');
	}

	const header = [...rows[0]];
	header[0] = header[0]?.replace(/^\uFEFF/, '') ?? '';

	if (header[0] !== 'key') {
		throw error(400, 'CSV header must start with "key"');
	}

	const languages = header
		.slice(1)
		.map((value) => value.trim())
		.filter(Boolean);

	if (languages.length === 0) {
		throw error(400, 'CSV header must include at least one language column');
	}

	const parsedRows: TranslationRow[] = rows.slice(1).map((columns) => {
		const key = (columns[0] ?? '').trim();

		if (!key) {
			throw error(400, 'Each CSV row must include a non-empty key');
		}

		const values = Object.fromEntries(
			languages.map((language, index) => [language, columns[index + 1] ?? ''])
		);

		return {
			key,
			values
		};
	});

	return {
		languages,
		primaryLanguage: languages[0],
		rows: parsedRows
	};
}

function parseCsvRows(source: string) {
	const normalized = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
	const rows: string[][] = [];
	let row: string[] = [];
	let current = '';
	let inQuotes = false;

	for (let index = 0; index < normalized.length; index += 1) {
		const char = normalized[index];
		const next = normalized[index + 1];

		if (char === '"') {
			if (inQuotes && next === '"') {
				current += '"';
				index += 1;
				continue;
			}

			inQuotes = !inQuotes;
			continue;
		}

		if (char === ',' && !inQuotes) {
			row.push(current);
			current = '';
			continue;
		}

		if (char === '\n' && !inQuotes) {
			row.push(current);

			if (!isCsvRowBlank(row)) {
				rows.push(row);
			}

			row = [];
			current = '';
			continue;
		}

		current += char;
	}

	if (inQuotes) {
		throw error(400, 'CSV contains an unterminated quoted field');
	}

	row.push(current);

	if (!isCsvRowBlank(row)) {
		rows.push(row);
	}

	return rows;
}

function isCsvRowBlank(row: string[]) {
	return row.every((value) => value.trim().length === 0);
}

function quoteCsv(value: string) {
	return `"${value.replaceAll('"', '""')}"`;
}

export function exportProjectCsv(project: TranslationProject) {
	const rows = [
		['key', ...project.languages],
		...project.rows.map((row) => [
			row.key,
			...project.languages.map((language) => row.values[language] ?? '')
		])
	];

	return rows
		.map((columns) => columns.map((column) => quoteCsv(String(column))).join(','))
		.join('\n');
}

export async function createProject(name: string, visibility: ProjectVisibility) {
	await ensureStorageReady();

	const now = new Date().toISOString();
	const project: TranslationProject = {
		id: randomUUID(),
		name: name.trim(),
		visibility,
		languages: [],
		primaryLanguage: '',
		rows: [],
		createdAt: now,
		updatedAt: now,
		sourceFileName: null
	};

	await writeProjectRecord(project);
	return project;
}

function createProjectEvent(input: {
	appId: string;
	type: ProjectEventType;
	fileName: string;
	newKeys?: string[];
	updatedKeys?: string[];
}) {
	return {
		id: randomUUID(),
		appId: input.appId,
		type: input.type,
		fileName: input.fileName,
		newKeys: input.newKeys ?? [],
		updatedKeys: input.updatedKeys ?? [],
		createdAt: new Date().toISOString()
	} satisfies ProjectEventRecord;
}

export async function replaceProjectCsv(projectId: string, fileName: string, csv: string) {
	const parsed = parseGodotCsv(csv);
	await ensureStorageReady();

	const project = await readProjectById(projectId);

	if (!project) {
		throw error(404, 'Project not found');
	}

	project.languages = parsed.languages;
	project.primaryLanguage = parsed.primaryLanguage;
	project.rows = parsed.rows;
	project.updatedAt = new Date().toISOString();
	project.sourceFileName = fileName;

	const projectEvent = createProjectEvent({
		appId: projectId,
		type: 'project_replace',
		fileName
	});

	await Promise.all([writeProjectRecord(project), writeProjectEventRecord(projectEvent)]);

	return project;
}

export async function mergeProjectCsv(projectId: string, fileName: string, csv: string) {
	const parsed = parseGodotCsv(csv);
	await ensureStorageReady();

	const project = await readProjectById(projectId);

	if (!project) {
		throw error(404, 'Project not found');
	}

	if (project.primaryLanguage && project.primaryLanguage !== parsed.primaryLanguage) {
		throw error(
			400,
			`Primary language mismatch. Expected ${project.primaryLanguage}, got ${parsed.primaryLanguage}.`
		);
	}

	const now = new Date().toISOString();
	const projectLanguages = [...project.languages];

	for (const language of parsed.languages) {
		if (!projectLanguages.includes(language)) {
			projectLanguages.push(language);
		}
	}

	project.languages = projectLanguages;
	project.primaryLanguage = project.primaryLanguage || parsed.primaryLanguage;

	const rowMap = new Map(project.rows.map((row) => [row.key, row]));
	const newKeys: string[] = [];
	const updatedKeys: string[] = [];

	for (const incomingRow of parsed.rows) {
		const existingRow = rowMap.get(incomingRow.key);

		if (!existingRow) {
			project.rows.push({
				key: incomingRow.key,
				values: Object.fromEntries(
					project.languages.map((language) => [language, incomingRow.values[language] ?? ''])
				)
			});
			newKeys.push(incomingRow.key);
			continue;
		}

		let changed = false;

		for (const language of parsed.languages) {
			const nextValue = incomingRow.values[language] ?? '';

			if ((existingRow.values[language] ?? '') !== nextValue) {
				existingRow.values[language] = nextValue;
				changed = true;
			}
		}

		if (changed) {
			updatedKeys.push(incomingRow.key);
		}
	}

	project.updatedAt = now;
	project.sourceFileName = fileName;

	const projectEvent = createProjectEvent({
		appId: projectId,
		type: 'project_merge',
		fileName,
		newKeys,
		updatedKeys
	});

	await Promise.all([writeProjectRecord(project), writeProjectEventRecord(projectEvent)]);

	return {
		project,
		newKeys,
		updatedKeys
	};
}

export async function updateUserRole(targetUserId: string, role: AppRole) {
	await ensureStorageReady();
	return withRedisLock(STORAGE_LOCK_KEYS.users, async () => {
		const user = await readUserById(targetUserId);

		if (!user) {
			throw error(404, 'User not found');
		}

		if (user.role === 'admin' && role !== 'admin') {
			const adminCount = (await readUsersCollection()).filter(
				(entry) => entry.role === 'admin'
			).length;

			if (adminCount <= 1) {
				throw error(400, 'At least one admin must remain');
			}
		}

		user.role = role;
		user.updatedAt = new Date().toISOString();
		await writeUserRecord(user);

		return user;
	});
}

export async function deleteUser(targetUserId: string) {
	await ensureStorageReady();
	return withRedisLock(STORAGE_LOCK_KEYS.users, async () => {
		const user = await readUserById(targetUserId);

		if (!user) {
			throw error(404, 'User not found');
		}

		if (user.role === 'admin') {
			const users = await readUsersCollection();
			const otherUsers = users.filter((entry) => entry.id !== targetUserId);
			const otherAdminCount = otherUsers.filter((entry) => entry.role === 'admin').length;

			if (otherUsers.length > 0 && otherAdminCount < 1) {
				throw error(400, 'At least one admin must remain');
			}
		}

		await Promise.all([deleteUserRecord(targetUserId), addDeletedUserId(targetUserId)]);
		return user;
	});
}

export async function updateProfilePrivacy(userId: string, anonymousContributions: boolean) {
	await ensureStorageReady();

	const user = await readUserById(userId);

	if (!user) {
		throw error(404, 'User not found');
	}

	user.anonymousContributions = anonymousContributions;
	user.updatedAt = new Date().toISOString();
	await writeUserRecord(user);

	return user;
}

export async function updateProjectTranslation(
	projectId: string,
	key: string,
	language: string,
	value: string
) {
	await ensureStorageReady();

	const project = await readProjectById(projectId);

	if (!project) {
		throw error(404, 'Project not found');
	}

	if (!project.languages.includes(language)) {
		throw error(404, 'Language not found');
	}

	const row = project.rows.find((entry) => entry.key === key);

	if (!row) {
		throw error(404, 'Translation key not found');
	}

	row.values[language] = value;
	project.updatedAt = new Date().toISOString();
	await writeProjectRecord(project);

	return row;
}

export async function updateProjectVisibility(projectId: string, visibility: ProjectVisibility) {
	await ensureStorageReady();

	const project = await readProjectById(projectId);

	if (!project) {
		throw error(404, 'Project not found');
	}

	project.visibility = visibility;
	project.updatedAt = new Date().toISOString();
	await writeProjectRecord(project);

	return project;
}

export async function createSuggestion(input: {
	appId: string;
	key: string;
	language: string;
	suggestion: string;
	comment: string;
	authorId: string;
}) {
	await ensureStorageReady();
	return withRedisLock(STORAGE_LOCK_KEYS.submissions, async () => {
		const project = await readProjectById(input.appId);

		if (!project) {
			throw error(404, 'Project not found');
		}

		if (!project.languages.includes(input.language)) {
			throw error(404, 'Language not found');
		}

		if (!project.rows.some((row) => row.key === input.key)) {
			throw error(404, 'Translation key not found');
		}

		const settings = await readSettings();
		const submissions = await readSubmissionsCollection();
		const cutoffTime = Date.now() - 60 * 60 * 1000;
		const recentSubmissions = submissions.filter(
			(submission) =>
				submission.authorId === input.authorId &&
				new Date(submission.createdAt).getTime() >= cutoffTime
		);

		if (recentSubmissions.length >= settings.submissionsPerHourLimit) {
			throw error(
				429,
				`Submission limit reached. You can send up to ${settings.submissionsPerHourLimit} suggestions per hour.`
			);
		}

		const now = new Date().toISOString();
		const submission: SubmissionRecord = {
			id: randomUUID(),
			appId: input.appId,
			key: input.key,
			language: input.language,
			suggestion: input.suggestion,
			comment: input.comment,
			authorId: input.authorId,
			status: 'pending',
			createdAt: now,
			updatedAt: now
		};

		await writeSubmissionRecord(submission);
		return submission;
	});
}

export async function setSubmissionStatus(submissionId: string, status: SubmissionStatus) {
	await ensureStorageReady();

	const submission = await readSubmissionById(submissionId);

	if (!submission) {
		throw error(404, 'Submission not found');
	}

	submission.status = status;
	submission.updatedAt = new Date().toISOString();

	if (status === 'accepted') {
		const project = await readProjectById(submission.appId);
		const row = project?.rows.find((entry) => entry.key === submission.key);

		if (project && row) {
			row.values[submission.language] = submission.suggestion;
			project.updatedAt = submission.updatedAt;
			await writeProjectRecord(project);
		}
	}

	await writeSubmissionRecord(submission);
	return submission;
}

export async function getProjectSubmissions(projectId: string) {
	await ensureStorageReady();

	return (await readSubmissionsCollection())
		.filter((submission) => submission.appId === projectId)
		.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function getProjectPendingSubmissionCount(projectId: string) {
	await ensureStorageReady();

	return (await readSubmissionsCollection()).filter(
		(submission) => submission.appId === projectId && submission.status === 'pending'
	).length;
}

export async function getUserSubmissions(userId: string) {
	await ensureStorageReady();

	return (await readSubmissionsCollection())
		.filter((submission) => submission.authorId === userId)
		.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function getProjectContributors(projectId: string) {
	await ensureStorageReady();

	const [submissions, users] = await Promise.all([
		readSubmissionsCollection(),
		readUsersCollection()
	]);
	const accepted = submissions.filter(
		(submission) => submission.appId === projectId && submission.status === 'accepted'
	);
	const counts = new Map<string, number>();

	for (const submission of accepted) {
		counts.set(submission.authorId, (counts.get(submission.authorId) ?? 0) + 1);
	}

	return [...counts.entries()]
		.map(([authorId, count]) => ({
			user: users.find((entry) => entry.id === authorId) ?? null,
			authorId,
			count
		}))
		.sort((left, right) => {
			const leftName = left.user?.name ?? DELETED_USER_LABEL;
			const rightName = right.user?.name ?? DELETED_USER_LABEL;

			return right.count - left.count || leftName.localeCompare(rightName);
		});
}

export async function getProjectHistory(projectId: string) {
	await ensureStorageReady();

	const [submissions, users, projectEventsCollection] = await Promise.all([
		readSubmissionsCollection(),
		readUsersCollection(),
		readProjectEventsCollection()
	]);

	const suggestionEvents = submissions
		.filter((submission) => submission.appId === projectId && submission.status === 'accepted')
		.map((submission) => {
			const user = users.find((entry) => entry.id === submission.authorId) ?? null;

			return {
				id: submission.id,
				type: 'suggestion' as const,
				time: submission.updatedAt,
				badge: 'APPROVED' as const,
				userName: user?.anonymousContributions ? 'Anon' : (user?.name ?? DELETED_USER_LABEL),
				key: submission.key,
				language: submission.language,
				href: `/apps/${projectId}/lang/${submission.language}#${rowAnchorId(submission.key)}`
			};
		});

	const projectEvents = projectEventsCollection
		.filter((event) => event.appId === projectId)
		.map((event) => ({
			id: event.id,
			type: event.type,
			time: event.createdAt,
			badge: event.type === 'project_replace' ? ('BREAKING' as const) : ('Update' as const),
			fileName: event.fileName,
			newKeys: event.newKeys,
			updatedKeys: event.updatedKeys
		}));

	return [...projectEvents, ...suggestionEvents].sort((left, right) =>
		right.time.localeCompare(left.time)
	);
}

export async function listUsers() {
	await ensureStorageReady();

	return [...(await readUsersCollection())].sort((left, right) =>
		left.createdAt.localeCompare(right.createdAt)
	);
}

export async function listProjects() {
	await ensureStorageReady();

	return [...(await readProjectsCollection())]
		.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
		.map(toProjectSummary);
}

export async function deleteProject(projectId: string) {
	await ensureStorageReady();

	const [project, submissions, projectEvents] = await Promise.all([
		readProjectById(projectId),
		readSubmissionsCollection(),
		readProjectEventsCollection()
	]);

	if (!project) {
		throw error(404, 'Project not found');
	}

	const relatedSubmissionIds = submissions
		.filter((submission) => submission.appId === projectId)
		.map((submission) => submission.id);
	const relatedProjectEventIds = projectEvents
		.filter((event) => event.appId === projectId)
		.map((event) => event.id);

	const pipeline = redis.pipeline();
	pipeline.hdel(STORAGE_KEYS.projects, projectId);

	if (relatedSubmissionIds.length > 0) {
		pipeline.hdel(STORAGE_KEYS.submissions, ...relatedSubmissionIds);
	}

	if (relatedProjectEventIds.length > 0) {
		pipeline.hdel(STORAGE_KEYS.projectEvents, ...relatedProjectEventIds);
	}

	await pipeline.exec();
	return project;
}
