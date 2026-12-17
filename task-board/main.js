"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VIEW_TYPE_STATS = exports.VIEW_TYPE_MEMO = exports.VIEW_TYPE_TASK_BOARD = void 0;
const obsidian_1 = require("obsidian");
exports.VIEW_TYPE_TASK_BOARD = 'task-board-view';
exports.VIEW_TYPE_MEMO = 'task-board-memo-view';
exports.VIEW_TYPE_STATS = 'task-board-stats-view';
const DEFAULT_PROPERTIES = [
    { id: 'work', name: '工作', color: '#3b82f6' },
    { id: 'study', name: '学习', color: '#22c55e' },
    { id: 'personal', name: '个人', color: '#f59e0b' },
    { id: 'project', name: '项目', color: '#a855f7' },
    { id: 'other', name: '其他', color: '#64748b' },
];
const DEFAULT_SETTINGS = {
    columns: 3,
    rows: 3,
    cardLogCount: 3,
    cardGap: 12,
    backgroundOpacity: 22,
    backgroundOverlay: 24,
    backgroundBlur: 0,
    properties: DEFAULT_PROPERTIES,
    tags: ['重要', '紧急', '长期', '工作日常'],
    metrics: [
        { id: 'first-edit', name: '已完成初步修改' },
        { id: 'submitted', name: '已经提交修改' },
    ],
    statsColumns: ['tag:重要', 'tag:紧急', 'tag:长期', 'tag:工作日常', 'metric:first-edit', 'metric:submitted'],
    cardTypography: { title: { size: 16, weight: 750, italic: false, color: '' }, property: { size: 16, weight: 750, italic: false, color: '' }, tags: { size: 12, weight: 500, italic: false, color: '' }, metrics: { size: 12, weight: 500, italic: false, color: '' }, logs: { size: 13, weight: 400, italic: false, color: '' } },
    logStatuses: [{ id: 'in-progress', name: '进行中', color: '#9ca3af' }, { id: 'done', name: '已完成', color: '#22c55e' }, { id: 'blocked', name: '受阻', color: '#ef4444' }],
};
function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
}
function createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
function formatDate(timestamp) {
    return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(timestamp));
}
function shortDate(timestamp) {
    return new Intl.DateTimeFormat('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(timestamp));
}
function safePositiveInt(value, fallback, min = 1, max = 12) {
    if (!Number.isFinite(value))
        return fallback;
    return Math.min(max, Math.max(min, Math.round(value)));
}
function uniqueStrings(values) {
    if (!Array.isArray(values))
        return [];
    return [...new Set(values.map((v) => String(v).trim()).filter(Boolean))];
}
function normalizeCardTextStyle(raw, fallback) { return { size: safePositiveInt(Number(raw?.size), fallback.size, 8, 32), weight: safePositiveInt(Number(raw?.weight), fallback.weight, 300, 900), italic: Boolean(raw?.italic ?? fallback.italic), color: typeof raw?.color === 'string' ? raw.color : fallback.color }; }
function normalizeSettings(raw) {
    const defaults = cloneDefaults();
    const settings = raw ?? {};
    const rawProperties = Array.isArray(settings.properties) ? settings.properties : defaults.properties;
    const properties = rawProperties
        .map((property, index) => ({
        id: String(property?.id ?? `property-${index + 1}`),
        name: String(property?.name ?? '').trim() || `属性 ${index + 1}`,
        color: String(property?.color ?? '#64748b'),
    }))
        .filter((property) => property.name);
    return {
        columns: safePositiveInt(Number(settings.columns), defaults.columns, 1, 8),
        rows: safePositiveInt(Number(settings.rows), defaults.rows, 1, 8),
        cardLogCount: safePositiveInt(Number(settings.cardLogCount), defaults.cardLogCount, 0, 10),
        cardGap: safePositiveInt(Number(settings.cardGap), defaults.cardGap, 4, 24),
        backgroundOpacity: safePositiveInt(Number(settings.backgroundOpacity), defaults.backgroundOpacity, 0, 100),
        backgroundOverlay: safePositiveInt(Number(settings.backgroundOverlay), defaults.backgroundOverlay, 0, 85),
        backgroundBlur: safePositiveInt(Number(settings.backgroundBlur), defaults.backgroundBlur, 0, 12),
        properties: properties.length > 0 ? properties : defaults.properties,
        tags: uniqueStrings(settings.tags).length > 0 ? uniqueStrings(settings.tags) : defaults.tags,
        metrics: (() => {
            const configured = Array.isArray(settings.metrics)
                ? settings.metrics.map((metric, index) => ({
                    id: String(metric?.id ?? `metric-${index + 1}`),
                    name: String(metric?.name ?? '').trim() || `指标 ${index + 1}`,
                })).filter((metric) => metric.name)
                : defaults.metrics.map((metric) => ({ ...metric }));
            if (!configured.some((metric) => metric.name.trim() === '暂停')) {
                const id = configured.some((metric) => metric.id === 'paused') ? 'paused-task' : 'paused';
                configured.push({ id, name: '暂停' });
            }
            if (!configured.some((metric) => metric.name.trim() === '监控')) {
                const id = configured.some((metric) => metric.id === 'monitor') ? 'monitor-task' : 'monitor';
                configured.push({ id, name: '监控' });
            }
            return configured;
        })(),
        statsColumns: (() => {
            const availableTags = uniqueStrings(settings.tags).length > 0 ? uniqueStrings(settings.tags) : defaults.tags;
            const configuredMetrics = Array.isArray(settings.metrics) ? settings.metrics.map((metric, index) => ({ id: String(metric?.id ?? `metric-${index + 1}`), name: String(metric?.name ?? '').trim() })) : defaults.metrics;
            if (!configuredMetrics.some((metric) => metric.name === '暂停'))
                configuredMetrics.push({ id: configuredMetrics.some((metric) => metric.id === 'paused') ? 'paused-task' : 'paused', name: '暂停' });
            if (!configuredMetrics.some((metric) => metric.name === '监控'))
                configuredMetrics.push({ id: configuredMetrics.some((metric) => metric.id === 'monitor') ? 'monitor-task' : 'monitor', name: '监控' });
            const availableMetrics = configuredMetrics.map((metric) => metric.id).filter(Boolean);
            const available = new Set([...availableTags.map((tag) => `tag:${tag}`), ...availableMetrics.map((id) => `metric:${id}`)]);
            const raw = uniqueStrings(settings.statsColumns);
            const migrated = raw.map((id) => {
                if (id === 'property')
                    return '';
                if (available.has(id))
                    return id;
                if (availableMetrics.includes(id))
                    return `metric:${id}`;
                if (availableTags.includes(id))
                    return `tag:${id}`;
                return '';
            }).filter((id) => id && available.has(id));
            const valid = uniqueStrings(migrated);
            return valid.length ? valid : [...available];
        })(),
        cardTypography: { title: normalizeCardTextStyle(settings.cardTypography?.title, defaults.cardTypography.title), property: normalizeCardTextStyle(settings.cardTypography?.property, defaults.cardTypography.property), tags: normalizeCardTextStyle(settings.cardTypography?.tags, defaults.cardTypography.tags), metrics: normalizeCardTextStyle(settings.cardTypography?.metrics, defaults.cardTypography.metrics), logs: normalizeCardTextStyle(settings.cardTypography?.logs, defaults.cardTypography.logs) },
        logStatuses: Array.isArray(settings.logStatuses) && settings.logStatuses.length ? settings.logStatuses.map((item, i) => ({ id: String(item?.id ?? `status-${i + 1}`), name: String(item?.name ?? '').trim() || `状态 ${i + 1}`, color: /^#[0-9a-fA-F]{6}$/.test(String(item?.color ?? '')) ? String(item.color) : '#9ca3af' })) : defaults.logStatuses,
    };
}
function createDemoTasks(settings) {
    const now = Date.now();
    const minutes = (n) => now - n * 60000;
    const propertyId = (id) => settings.properties.some((p) => p.id === id) ? id : settings.properties[0].id;
    const demo = [
        ['完成 SQL 数据提取', 'work', ['重要'], '完成申请、合同、贷款表关联。'],
        ['复习 TypeScript', 'study', ['长期'], '复习 interface、type 和泛型。'],
        ['整理 Obsidian 插件需求', 'project', ['重要'], '完成 3×3 卡片布局设计。'],
        ['跑步 30 分钟', 'personal', ['日常'], '今天完成 5 公里。'],
        ['设计任务卡片', 'project', ['长期'], '增加任务类型颜色。'],
        ['整理本周工作', 'work', ['工作日常'], '整理本周重点事项。'],
        ['阅读技术文档', 'study', ['长期'], '阅读 Obsidian ItemView 文档。'],
        ['购买生活用品', 'personal', [], ''],
        ['剩余任务示例 1', 'other', ['紧急'], ''],
        ['剩余任务示例 2', 'other', [], ''],
    ];
    const boardCapacity = Math.max(0, settings.columns * settings.rows);
    return demo.map(([title, oldProperty, tags, log], index) => {
        const createdAt = minutes(480 - index * 20);
        const updatedAt = minutes(20 + index * 10);
        const metrics = {};
        settings.metrics.forEach((metric, metricIndex) => {
            metrics[metric.id] = index < 2 && metricIndex === 0;
        });
        const logs = log
            ? [{ id: createId('log'), content: log, editedAt: updatedAt }]
            : [];
        return {
            id: createId('task'),
            title: title,
            propertyId: propertyId(oldProperty),
            tags: uniqueStrings(tags),
            metrics,
            logs,
            createdAt,
            updatedAt,
            completed: false,
            visibleOnBoard: index < boardCapacity,
        };
    });
}
function getProperty(settings, propertyId) {
    return settings.properties.find((property) => property.id === propertyId) ?? settings.properties[0] ?? {
        id: 'other',
        name: '其他',
        color: '#64748b',
    };
}
class TaskBoardPlugin extends obsidian_1.Plugin {
    constructor() {
        super(...arguments);
        this.data = {
            tasks: [],
            settings: cloneDefaults(),
            memoTopics: [],
        };
    }
    async onload() {
        await this.loadPluginData();
        this.registerView(exports.VIEW_TYPE_TASK_BOARD, (leaf) => new TaskBoardView(leaf, this));
        this.registerView(exports.VIEW_TYPE_MEMO, (leaf) => new MemoView(leaf, this));
        this.registerView(exports.VIEW_TYPE_STATS, (leaf) => new StatsView(leaf, this));
        this.addSettingTab(new TaskBoardSettingTab(this.app, this));
        this.addRibbonIcon('layout-dashboard', '打开任务看板', () => void this.activateView(exports.VIEW_TYPE_TASK_BOARD));
        this.addRibbonIcon('notebook-pen', '打开备忘录', () => void this.activateView(exports.VIEW_TYPE_MEMO));
        this.addRibbonIcon('table-properties', '打开任务统计', () => void this.activateView(exports.VIEW_TYPE_STATS));
        this.addCommand({
            id: 'open-task-board',
            name: '打开任务看板',
            callback: () => void this.activateView(exports.VIEW_TYPE_TASK_BOARD),
        });
        this.addCommand({
            id: 'open-memo',
            name: '打开备忘录',
            callback: () => void this.activateView(exports.VIEW_TYPE_MEMO),
        });
        this.addCommand({
            id: 'open-stats',
            name: '打开任务统计',
            callback: () => void this.activateView(exports.VIEW_TYPE_STATS),
        });
        this.addCommand({
            id: 'create-task',
            name: '新建任务',
            callback: () => void this.createAndOpenTask(),
        });
    }
    async loadPluginData() {
        const raw = await this.loadData();
        const settings = normalizeSettings(raw?.settings);
        const rawTasks = Array.isArray(raw?.tasks) ? raw.tasks : [];
        const boardCapacity = Math.max(0, settings.columns * settings.rows);
        let tasks;
        if (rawTasks.length === 0) {
            tasks = createDemoTasks(settings);
        }
        else {
            tasks = rawTasks.map((rawTask, index) => {
                const oldType = String(rawTask.propertyId ?? rawTask.type ?? settings.properties[0]?.id ?? 'other');
                const propertyId = settings.properties.some((p) => p.id === oldType)
                    ? oldType
                    : settings.properties[0]?.id ?? 'other';
                const metrics = {};
                const oldMetrics = rawTask.metrics && typeof rawTask.metrics === 'object' ? rawTask.metrics : {};
                settings.metrics.forEach((metric) => {
                    metrics[metric.id] = Boolean(oldMetrics[metric.id]);
                });
                return {
                    id: String(rawTask.id ?? createId('task')),
                    title: String(rawTask.title ?? '未命名任务'),
                    propertyId,
                    tags: uniqueStrings(rawTask.tags),
                    metrics,
                    logs: Array.isArray(rawTask.logs)
                        ? rawTask.logs.map((log) => ({
                            id: String(log.id ?? createId('log')),
                            content: String(log.content ?? ''),
                            editedAt: Number(log.editedAt ?? Date.now()),
                        }))
                        : [],
                    createdAt: Number(rawTask.createdAt ?? Date.now()),
                    updatedAt: Number(rawTask.updatedAt ?? Date.now()),
                    completed: Boolean(rawTask.completed),
                    visibleOnBoard: typeof rawTask.visibleOnBoard === 'boolean'
                        ? rawTask.visibleOnBoard
                        : index < boardCapacity,
                    backgroundImagePath: typeof rawTask.backgroundImagePath === 'string' && rawTask.backgroundImagePath.trim()
                        ? rawTask.backgroundImagePath
                        : undefined,
                };
            });
        }
        const memoTopics = Array.isArray(raw?.memoTopics)
            ? raw.memoTopics.map((topic, topicIndex) => ({
                id: String(topic.id ?? createId('topic')),
                order: Number.isFinite(Number(topic.order)) ? Number(topic.order) : topicIndex,
                title: String(topic.title ?? '未命名主题'),
                pinned: Boolean(topic.pinned),
                createdAt: Number(topic.createdAt ?? Date.now()),
                updatedAt: Number(topic.updatedAt ?? Date.now()),
                notes: Array.isArray(topic.notes)
                    ? topic.notes.map((note, noteIndex) => ({
                        id: String(note.id ?? createId('note')),
                        order: Number.isFinite(Number(note.order)) ? Number(note.order) : noteIndex,
                        content: String(note.content ?? ''),
                        createdAt: Number(note.createdAt ?? Date.now()),
                        updatedAt: Number(note.updatedAt ?? Date.now()),
                    }))
                        .sort((a, b) => a.order - b.order)
                        .map((note, index) => ({ ...note, order: index }))
                    : [],
            }))
                .sort((a, b) => a.order - b.order)
                .map((topic, index) => ({ ...topic, order: index }))
            : [];
        this.data = { tasks, settings, memoTopics };
        await this.savePluginData();
    }
    async savePluginData() {
        await this.saveData(this.data);
    }
    async activateView(viewType) {
        const existing = this.app.workspace.getLeavesOfType(viewType)[0];
        if (existing) {
            await this.app.workspace.revealLeaf(existing);
            return;
        }
        const leaf = this.app.workspace.getLeaf('tab');
        await leaf.setViewState({ type: viewType, active: true });
        await this.app.workspace.revealLeaf(leaf);
    }
    getTask(taskId) {
        return this.data.tasks.find((task) => task.id === taskId);
    }
    async createTask(title = '新任务') {
        const now = Date.now();
        const metrics = {};
        this.data.settings.metrics.forEach((metric) => { metrics[metric.id] = false; });
        const task = {
            id: createId('task'),
            title,
            propertyId: this.data.settings.properties[0]?.id ?? 'other',
            tags: [],
            metrics,
            logs: [],
            createdAt: now,
            updatedAt: now,
            completed: false,
            visibleOnBoard: true,
            backgroundImagePath: undefined,
        };
        this.data.tasks.unshift(task);
        await this.savePluginData();
        this.refreshViews();
        return task;
    }
    async createAndOpenTask() {
        const task = await this.createTask();
        new TaskModal(this.app, this, task.id).open();
    }
    async deleteTask(taskId) {
        const task = this.getTask(taskId);
        if (task?.backgroundImagePath)
            await this.deleteBackgroundFile(task.backgroundImagePath);
        this.data.tasks = this.data.tasks.filter((item) => item.id !== taskId);
        await this.savePluginData();
        this.refreshViews();
        new obsidian_1.Notice('任务已删除');
    }
    async saveTask(task) {
        task.updatedAt = Date.now();
        await this.savePluginData();
        this.refreshViews();
    }
    async ensureVaultFolder(path) {
        const parts = (0, obsidian_1.normalizePath)(path).split('/').filter(Boolean);
        let current = '';
        for (const part of parts) {
            current = current ? `${current}/${part}` : part;
            if (!this.app.vault.getAbstractFileByPath(current)) {
                await this.app.vault.createFolder(current);
            }
        }
    }
    async deleteBackgroundFile(path) {
        const file = this.app.vault.getAbstractFileByPath((0, obsidian_1.normalizePath)(path));
        if (file instanceof obsidian_1.TFile) {
            try {
                await this.app.vault.delete(file);
            }
            catch {
                // Ignore a missing/unavailable background file.
            }
        }
    }
    async setTaskBackground(taskId, file) {
        const task = this.getTask(taskId);
        if (!task)
            return;
        if (!file.type.startsWith('image/')) {
            new obsidian_1.Notice('请选择图片文件。');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            new obsidian_1.Notice('图片不能超过 10 MB。建议使用压缩后的 JPG/PNG。');
            return;
        }
        const folder = 'Task Board/Backgrounds';
        await this.ensureVaultFolder(folder);
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').slice(-80) || 'background-image';
        const path = (0, obsidian_1.normalizePath)(`${folder}/${task.id}-${Date.now()}-${cleanName}`);
        await this.app.vault.createBinary(path, await file.arrayBuffer());
        const oldPath = task.backgroundImagePath;
        task.backgroundImagePath = path;
        await this.savePluginData();
        if (oldPath && oldPath !== path)
            await this.deleteBackgroundFile(oldPath);
        this.refreshViews();
    }
    async clearTaskBackground(taskId) {
        const task = this.getTask(taskId);
        if (!task)
            return;
        const oldPath = task.backgroundImagePath;
        task.backgroundImagePath = undefined;
        await this.savePluginData();
        if (oldPath)
            await this.deleteBackgroundFile(oldPath);
        this.refreshViews();
    }
    getTaskBackgroundUrl(task) {
        if (!task.backgroundImagePath)
            return null;
        const file = this.app.vault.getAbstractFileByPath((0, obsidian_1.normalizePath)(task.backgroundImagePath));
        return file instanceof obsidian_1.TFile ? this.app.vault.getResourcePath(file) : null;
    }
    async reorderVisibleTasks(draggedId, targetId) {
        if (draggedId === targetId)
            return;
        const visibleIndexes = this.data.tasks
            .map((task, index) => ({ task, index }))
            .filter(({ task }) => task.visibleOnBoard)
            .map(({ index }) => index);
        const draggedIndexInVisible = visibleIndexes.findIndex((index) => this.data.tasks[index].id === draggedId);
        const targetIndexInVisible = visibleIndexes.findIndex((index) => this.data.tasks[index].id === targetId);
        if (draggedIndexInVisible < 0 || targetIndexInVisible < 0)
            return;
        const visibleTasks = visibleIndexes.map((index) => this.data.tasks[index]);
        const [dragged] = visibleTasks.splice(draggedIndexInVisible, 1);
        visibleTasks.splice(targetIndexInVisible, 0, dragged);
        visibleIndexes.forEach((index, position) => {
            this.data.tasks[index] = visibleTasks[position];
        });
        await this.savePluginData();
        this.refreshViews();
    }
    async reorderMemoTopics(draggedId, targetId) {
        if (draggedId === targetId)
            return;
        const dragged = this.data.memoTopics.find((topic) => topic.id === draggedId);
        const target = this.data.memoTopics.find((topic) => topic.id === targetId);
        if (!dragged || !target || dragged.pinned !== target.pinned)
            return;
        const group = this.data.memoTopics
            .filter((topic) => topic.pinned === dragged.pinned)
            .sort((a, b) => a.order - b.order);
        const from = group.findIndex((topic) => topic.id === draggedId);
        const to = group.findIndex((topic) => topic.id === targetId);
        if (from < 0 || to < 0)
            return;
        const [item] = group.splice(from, 1);
        group.splice(to, 0, item);
        group.forEach((topic, index) => { topic.order = index; });
        const pinnedGroup = this.data.memoTopics.filter((topic) => topic.pinned).sort((a, b) => a.order - b.order);
        const unpinnedGroup = this.data.memoTopics.filter((topic) => !topic.pinned).sort((a, b) => a.order - b.order);
        let order = 0;
        [...pinnedGroup, ...unpinnedGroup].forEach((topic) => { topic.order = order++; });
        this.data.memoTopics = [...pinnedGroup, ...unpinnedGroup];
        await this.savePluginData();
        this.refreshViews();
    }
    async reorderMemoNotes(topicId, draggedId, targetId) {
        if (draggedId === targetId)
            return;
        const topic = this.data.memoTopics.find((item) => item.id === topicId);
        if (!topic)
            return;
        const from = topic.notes.findIndex((note) => note.id === draggedId);
        const to = topic.notes.findIndex((note) => note.id === targetId);
        if (from < 0 || to < 0)
            return;
        const [item] = topic.notes.splice(from, 1);
        topic.notes.splice(to, 0, item);
        topic.notes.forEach((note, index) => { note.order = index; });
        topic.updatedAt = Date.now();
        await this.savePluginData();
        this.refreshViews();
    }
    refreshViews() {
        window.requestAnimationFrame(() => {
            for (const viewType of [exports.VIEW_TYPE_TASK_BOARD, exports.VIEW_TYPE_MEMO, exports.VIEW_TYPE_STATS]) {
                for (const leaf of this.app.workspace.getLeavesOfType(viewType)) {
                    const view = leaf.view;
                    if (view?.getViewType?.() === viewType && typeof view.render === 'function') {
                        view.render();
                    }
                }
            }
        });
    }
}
exports.default = TaskBoardPlugin;
class TaskBoardSettingTab extends obsidian_1.PluginSettingTab {
    constructor(app, plugin) {
        super(app, plugin);
        this.taskBoardPlugin = plugin;
    }
    display() {
        const container = this.containerEl;
        container.empty();
        container.createEl('h2', { text: 'Jobs 设置' });
        container.createEl('h3', { text: '任务界面' });
        new obsidian_1.Setting(container)
            .setName('横向卡片数量')
            .setDesc('例如 3 表示每行 3 张卡片。')
            .addText((text) => text
            .setValue(String(this.taskBoardPlugin.data.settings.columns))
            .onChange(async (value) => {
            this.taskBoardPlugin.data.settings.columns = safePositiveInt(Number(value), 3, 1, 8);
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        new obsidian_1.Setting(container)
            .setName('纵向卡片数量')
            .setDesc('例如 3 表示总共 3 行。')
            .addText((text) => text
            .setValue(String(this.taskBoardPlugin.data.settings.rows))
            .onChange(async (value) => {
            this.taskBoardPlugin.data.settings.rows = safePositiveInt(Number(value), 3, 1, 8);
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        new obsidian_1.Setting(container)
            .setName('卡片日志条数')
            .setDesc('卡片上最多显示最近几条日志。')
            .addText((text) => text
            .setValue(String(this.taskBoardPlugin.data.settings.cardLogCount))
            .onChange(async (value) => {
            this.taskBoardPlugin.data.settings.cardLogCount = safePositiveInt(Number(value), 3, 0, 10);
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        new obsidian_1.Setting(container)
            .setName('卡片间距')
            .setDesc('任务卡片之间的间距，单位为像素。')
            .addText((text) => text
            .setValue(String(this.taskBoardPlugin.data.settings.cardGap))
            .onChange(async (value) => {
            this.taskBoardPlugin.data.settings.cardGap = safePositiveInt(Number(value), 12, 4, 24);
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        container.createEl('h3', { text: '卡片文字样式' });
        container.createDiv({ text: '分别设置任务名称、任务属性、标签、任务指标和日志的字号、字重、斜体和颜色。字重仅提供视觉差异明显的“细”和“中等”；颜色留空表示跟随主题。', cls: 'task-board-setting-hint' });
        const typography = this.taskBoardPlugin.data.settings.cardTypography;
        this.renderCardTextStyle(container, '任务名称', typography.title);
        this.renderCardTextStyle(container, '任务属性', typography.property);
        this.renderCardTextStyle(container, '任务标签', typography.tags);
        this.renderCardTextStyle(container, '任务指标', typography.metrics);
        this.renderCardTextStyle(container, '任务日志', typography.logs);
        container.createEl('h4', { text: '任务背景图片' });
        container.createDiv({
            text: '任务可以使用本地图片作为卡片背景。图片会复制到当前 Vault 的 “Task Board/Backgrounds” 文件夹，因此换电脑并同步 Vault 后仍然可以使用。',
            cls: 'task-board-setting-hint',
        });
        new obsidian_1.Setting(container)
            .setName('背景图片透明度')
            .setDesc('数值越高，背景图片越明显。0 表示完全隐藏。')
            .addSlider((slider) => slider
            .setLimits(0, 100, 1)
            .setValue(this.taskBoardPlugin.data.settings.backgroundOpacity)
            .setDynamicTooltip()
            .onChange(async (value) => {
            this.taskBoardPlugin.data.settings.backgroundOpacity = value;
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        new obsidian_1.Setting(container)
            .setName('背景图片模糊')
            .setDesc('给背景图片增加轻微模糊，让任务文字更容易阅读。')
            .addSlider((slider) => slider
            .setLimits(0, 12, 1)
            .setValue(this.taskBoardPlugin.data.settings.backgroundBlur)
            .setDynamicTooltip()
            .onChange(async (value) => {
            this.taskBoardPlugin.data.settings.backgroundBlur = value;
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        new obsidian_1.Setting(container)
            .setName('背景遮罩强度')
            .setDesc('在背景图片上叠加一层半透明遮罩，提升卡片文字的可读性。')
            .addSlider((slider) => slider
            .setLimits(0, 85, 1)
            .setValue(this.taskBoardPlugin.data.settings.backgroundOverlay)
            .setDynamicTooltip()
            .onChange(async (value) => {
            this.taskBoardPlugin.data.settings.backgroundOverlay = value;
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        container.createEl('h3', { text: '任务属性' });
        container.createDiv({
            text: '属性就是任务的主分类，例如“工作、学习、项目”。每个属性可以设置自己的颜色。',
            cls: 'task-board-setting-hint',
        });
        const propertiesContainer = container.createDiv({ cls: 'task-board-setting-list' });
        this.taskBoardPlugin.data.settings.properties.forEach((property) => {
            this.renderPropertySetting(propertiesContainer, property);
        });
        new obsidian_1.Setting(container)
            .addButton((button) => button
            .setButtonText('＋ 添加任务属性')
            .onClick(async () => {
            this.taskBoardPlugin.data.settings.properties.push({
                id: createId('property'),
                name: '新属性',
                color: '#64748b',
            });
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
            this.display();
        }));
        container.createEl('h3', { text: '任务标签' });
        container.createDiv({
            text: '每行输入一个标签。任务编辑窗口会提供勾选框。',
            cls: 'task-board-setting-hint',
        });
        new obsidian_1.Setting(container)
            .setName('可用标签')
            .addTextArea((text) => text
            .setPlaceholder('重要\n紧急\n长期')
            .setValue(this.taskBoardPlugin.data.settings.tags.join('\n'))
            .onChange(async (value) => {
            const nextTags = uniqueStrings(value.split(/[\n,，]/));
            const currentStats = this.taskBoardPlugin.data.settings.statsColumns;
            const oldTagColumns = new Set(currentStats.filter((id) => id.startsWith('tag:')));
            this.taskBoardPlugin.data.settings.tags = nextTags;
            const nextTagColumns = nextTags.map((tag) => `tag:${tag}`);
            this.taskBoardPlugin.data.settings.statsColumns = [
                ...currentStats.filter((id) => !id.startsWith('tag:') || nextTagColumns.includes(id)),
                ...nextTagColumns.filter((id) => !oldTagColumns.has(id) && !currentStats.includes(id)),
            ];
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
        }));
        container.createEl('h3', { text: '任务指标' });
        container.createDiv({
            text: '这些指标会同时出现在任务卡片底部，也可以作为“任务指标”统计页的列。',
            cls: 'task-board-setting-hint',
        });
        const metricsContainer = container.createDiv({ cls: 'task-board-setting-list' });
        this.taskBoardPlugin.data.settings.metrics.forEach((metric) => {
            this.renderMetricSetting(metricsContainer, metric);
        });
        new obsidian_1.Setting(container)
            .addButton((button) => button
            .setButtonText('＋ 添加任务指标')
            .onClick(async () => {
            const id = createId('metric');
            this.taskBoardPlugin.data.settings.metrics.push({ id, name: '新指标' });
            this.taskBoardPlugin.data.settings.statsColumns.push(`metric:${id}`);
            await this.taskBoardPlugin.savePluginData();
            this.taskBoardPlugin.refreshViews();
            this.display();
        }));
        container.createEl('h3', { text: '日志状态' });
        container.createDiv({ text: '配置日志状态的名称和颜色。编辑任务中的日志状态选择会使用这些选项，保存任务修改后应用到卡片左侧色条。', cls: 'task-board-setting-hint' });
        const logStatusList = container.createDiv({ cls: 'task-board-log-status-list' });
        this.taskBoardPlugin.data.settings.logStatuses.forEach((item, index) => {
            const row = logStatusList.createDiv({ cls: 'task-board-log-status-setting' });
            const nameInput = row.createEl('input', { type: 'text', value: item.name, placeholder: '状态名称' });
            const colorInput = row.createEl('input', { type: 'color', value: item.color });
            const remove = row.createEl('button', { text: '删除', cls: 'task-board-setting-remove' });
            nameInput.addEventListener('change', async () => { item.name = nameInput.value.trim() || `状态 ${index + 1}`; await this.taskBoardPlugin.savePluginData(); this.taskBoardPlugin.refreshViews(); });
            colorInput.addEventListener('change', async () => { item.color = colorInput.value; await this.taskBoardPlugin.savePluginData(); this.taskBoardPlugin.refreshViews(); });
            remove.addEventListener('click', async () => { this.taskBoardPlugin.data.settings.logStatuses = this.taskBoardPlugin.data.settings.logStatuses.filter((status) => status.id !== item.id); await this.taskBoardPlugin.savePluginData(); this.taskBoardPlugin.refreshViews(); this.display(); });
        });
        new obsidian_1.Setting(container).addButton((button) => button.setButtonText('＋ 添加日志状态').onClick(async () => { this.taskBoardPlugin.data.settings.logStatuses.push({ id: createId('log-status'), name: '新状态', color: '#9ca3af' }); await this.taskBoardPlugin.savePluginData(); this.display(); }));
        container.createEl('h3', { text: '统计表列' });
        container.createDiv({
            text: '选择哪些维度出现在统计表中。',
            cls: 'task-board-setting-hint',
        });
        const renderSortableStatsGroup = (title, ids, getName) => {
            container.createEl('h4', { text: title });
            const list = container.createDiv({ cls: 'task-board-sortable-stat-list' });
            let draggedId = '';
            ids.forEach((id) => {
                const row = list.createDiv({ cls: 'task-board-sortable-stat-row', attr: { draggable: 'true' } });
                row.dataset.statId = id;
                row.createSpan({ text: '⠿', cls: 'task-board-sortable-handle' });
                row.createSpan({ text: getName(id), cls: 'task-board-sortable-stat-name' });
                row.addEventListener('dragstart', (event) => { draggedId = id; row.addClass('is-dragging'); event.dataTransfer?.setData('text/plain', id); });
                row.addEventListener('dragend', () => row.removeClass('is-dragging'));
                row.addEventListener('dragover', (event) => event.preventDefault());
                row.addEventListener('drop', (event) => {
                    event.preventDefault();
                    const source = event.dataTransfer?.getData('text/plain') || draggedId;
                    if (!source || source === id)
                        return;
                    const current = this.taskBoardPlugin.data.settings.statsColumns;
                    const groupIds = current.filter((value) => value.startsWith(title === '任务标签' ? 'tag:' : 'metric:'));
                    const from = groupIds.indexOf(source);
                    const to = groupIds.indexOf(id);
                    if (from < 0 || to < 0)
                        return;
                    groupIds.splice(to, 0, ...groupIds.splice(from, 1));
                    const other = current.filter((value) => !value.startsWith(title === '任务标签' ? 'tag:' : 'metric:'));
                    this.taskBoardPlugin.data.settings.statsColumns = title === '任务标签' ? [...groupIds, ...other] : [...other.filter((v) => v.startsWith('tag:')), ...groupIds];
                    // Reorder the existing rows in place so the settings pane keeps its scroll position.
                    groupIds.forEach((value) => {
                        const matchingRow = Array.from(list.querySelectorAll('.task-board-sortable-stat-row')).find((item) => item.dataset.statId === value);
                        if (matchingRow)
                            list.appendChild(matchingRow);
                    });
                    void this.taskBoardPlugin.savePluginData().then(() => this.taskBoardPlugin.refreshViews());
                });
            });
        };
        renderSortableStatsGroup('任务标签', this.taskBoardPlugin.data.settings.statsColumns.filter((id) => id.startsWith('tag:')), (id) => `#${id.slice(4)}`);
        renderSortableStatsGroup('任务指标', this.taskBoardPlugin.data.settings.statsColumns.filter((id) => id.startsWith('metric:')), (id) => this.taskBoardPlugin.data.settings.metrics.find((m) => `metric:${m.id}` === id)?.name ?? id);
        container.createEl('h3', { text: '其他' });
        new obsidian_1.Setting(container)
            .setName('任务排序说明')
            .setDesc('任务卡片按“显示在看板”选择结果排列。');
    }
    renderCardTextStyle(container, name, style) {
        const group = container.createDiv({ cls: 'task-board-typography-group' });
        group.createEl('h4', { text: name });
        new obsidian_1.Setting(group).setName('字号').addText((text) => text.setValue(String(style.size)).onChange(async (value) => { style.size = safePositiveInt(Number(value), style.size, 8, 32); await this.taskBoardPlugin.savePluginData(); this.taskBoardPlugin.refreshViews(); }));
        new obsidian_1.Setting(group).setName('粗细').addDropdown((drop) => drop.addOptions({ '300': '细', '500': '中等' }).setValue(style.weight >= 500 ? '500' : '300').onChange(async (value) => { style.weight = Number(value); await this.taskBoardPlugin.savePluginData(); this.taskBoardPlugin.refreshViews(); }));
        new obsidian_1.Setting(group).setName('斜体').addToggle((toggle) => toggle.setValue(style.italic).onChange(async (value) => { style.italic = value; await this.taskBoardPlugin.savePluginData(); this.taskBoardPlugin.refreshViews(); }));
        new obsidian_1.Setting(group).setName('颜色').addText((text) => text.setPlaceholder('留空跟随主题，例如 #ffffff').setValue(style.color).onChange(async (value) => { style.color = value.trim(); await this.taskBoardPlugin.savePluginData(); this.taskBoardPlugin.refreshViews(); }));
    }
    renderPropertySetting(container, property) {
        const row = container.createDiv({ cls: 'task-board-setting-item' });
        const nameInput = row.createEl('input', {
            type: 'text',
            value: property.name,
            cls: 'task-board-setting-inline-input',
        });
        const colorInput = row.createEl('input', {
            type: 'color',
            value: property.color,
            cls: 'task-board-setting-color',
        });
        const deleteButton = row.createEl('button', { text: '删除' });
        nameInput.addEventListener('change', () => {
            property.name = nameInput.value.trim() || '未命名属性';
            void this.taskBoardPlugin.savePluginData().then(() => this.taskBoardPlugin.refreshViews());
        });
        colorInput.addEventListener('change', () => {
            property.color = colorInput.value;
            void this.taskBoardPlugin.savePluginData().then(() => this.taskBoardPlugin.refreshViews());
        });
        deleteButton.addEventListener('click', () => {
            if (this.taskBoardPlugin.data.settings.properties.length <= 1) {
                new obsidian_1.Notice('至少需要保留一个任务属性');
                return;
            }
            const fallbackId = this.taskBoardPlugin.data.settings.properties.find((item) => item.id !== property.id)?.id;
            this.taskBoardPlugin.data.tasks.forEach((task) => {
                if (task.propertyId === property.id && fallbackId)
                    task.propertyId = fallbackId;
            });
            this.taskBoardPlugin.data.settings.properties = this.taskBoardPlugin.data.settings.properties.filter((item) => item.id !== property.id);
            void this.taskBoardPlugin.savePluginData().then(() => {
                this.taskBoardPlugin.refreshViews();
                this.display();
            });
        });
    }
    renderMetricSetting(container, metric) {
        const row = container.createDiv({ cls: 'task-board-setting-item' });
        const nameInput = row.createEl('input', {
            type: 'text',
            value: metric.name,
            cls: 'task-board-setting-inline-input',
        });
        const deleteButton = row.createEl('button', { text: '删除' });
        nameInput.addEventListener('change', () => {
            metric.name = nameInput.value.trim() || '未命名指标';
            void this.taskBoardPlugin.savePluginData().then(() => {
                this.taskBoardPlugin.refreshViews();
                this.display();
            });
        });
        deleteButton.addEventListener('click', () => {
            this.taskBoardPlugin.data.settings.metrics = this.taskBoardPlugin.data.settings.metrics.filter((item) => item.id !== metric.id);
            this.taskBoardPlugin.data.settings.statsColumns = this.taskBoardPlugin.data.settings.statsColumns.filter((id) => id !== `metric:${metric.id}`);
            this.taskBoardPlugin.data.tasks.forEach((task) => delete task.metrics[metric.id]);
            void this.taskBoardPlugin.savePluginData().then(() => {
                this.taskBoardPlugin.refreshViews();
                this.display();
            });
        });
    }
}
class TaskBoardView extends obsidian_1.ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
        this.boardMode = 'active';
    }
    getViewType() { return exports.VIEW_TYPE_TASK_BOARD; }
    getDisplayText() { return 'Jobs'; }
    getIcon() { return 'layout-dashboard'; }
    async onOpen() { this.render(); }
    async onClose() { this.contentEl.empty(); }
    render() {
        const root = this.contentEl;
        root.empty();
        root.addClass('task-board-view');
        const { columns, rows } = this.plugin.data.settings;
        const slotCount = Math.max(1, columns * rows);
        const cardCapacity = slotCount;
        const header = root.createDiv({ cls: 'task-board-header' });
        const headerText = header.createDiv({ cls: 'task-board-header-text' });
        const modeTitle = this.boardMode === 'paused' ? '暂停任务' : this.boardMode === 'monitor' ? '监控任务' : 'Jobs';
        headerText.createEl('h2', { text: modeTitle, cls: 'task-board-heading' });
        const pausedMetric = this.plugin.data.settings.metrics.find((metric) => metric.name.trim() === '暂停');
        const monitorMetric = this.plugin.data.settings.metrics.find((metric) => metric.name.trim() === '监控');
        const isPaused = (task) => Boolean(pausedMetric && task.metrics[pausedMetric.id]);
        const isMonitored = (task) => Boolean(monitorMetric && task.metrics[monitorMetric.id]);
        const modeTasks = this.plugin.data.tasks.filter((task) => this.boardMode === 'paused' ? isPaused(task) : this.boardMode === 'monitor' ? (!isPaused(task) && isMonitored(task)) : (!isPaused(task) && !isMonitored(task)));
        const visibleCount = modeTasks.filter((task) => task.visibleOnBoard).length;
        const modeLabel = this.boardMode === 'paused' ? '暂停' : this.boardMode === 'monitor' ? '监控' : '开发中';
        headerText.createDiv({
            text: `${visibleCount} 个${modeLabel}任务 · ${columns} × ${rows} 看板`,
            cls: 'task-board-subtitle',
        });
        const actions = header.createDiv({ cls: 'task-board-header-actions' });
        const memoButton = actions.createEl('button', { text: '备忘录', cls: 'task-board-secondary-button' });
        memoButton.addEventListener('click', () => void this.plugin.activateView(exports.VIEW_TYPE_MEMO));
        const statsButton = actions.createEl('button', { text: '统计', cls: 'task-board-secondary-button' });
        statsButton.addEventListener('click', () => void this.plugin.activateView(exports.VIEW_TYPE_STATS));
        const allTasksButton = actions.createEl('button', { text: '显示所有任务', cls: 'task-board-secondary-button' });
        allTasksButton.addEventListener('click', () => new AllTasksModal(this.app, this.plugin).open());
        if (this.boardMode !== 'paused') {
            const pauseButton = actions.createEl('button', { text: '显示暂停中任务', cls: 'task-board-secondary-button' });
            pauseButton.addEventListener('click', () => { this.boardMode = 'paused'; this.render(); });
        }
        if (this.boardMode !== 'monitor') {
            const monitorButton = actions.createEl('button', { text: '显示监控任务', cls: 'task-board-secondary-button' });
            monitorButton.addEventListener('click', () => { this.boardMode = 'monitor'; this.render(); });
        }
        if (this.boardMode !== 'active') {
            const activeButton = actions.createEl('button', { text: '显示开发中任务', cls: 'task-board-secondary-button' });
            activeButton.addEventListener('click', () => { this.boardMode = 'active'; this.render(); });
        }
        const addButton = actions.createEl('button', { text: '+ 新建任务', cls: 'task-board-add-button' });
        addButton.addEventListener('click', () => void this.plugin.createAndOpenTask());
        const grid = root.createDiv({ cls: 'task-board-grid' });
        grid.style.setProperty('--task-columns', String(columns));
        grid.style.setProperty('--task-rows', String(rows));
        grid.style.setProperty('--task-gap', `${this.plugin.data.settings.cardGap}px`);
        const visibleTasks = modeTasks
            .filter((task) => task.visibleOnBoard)
            .slice(0, cardCapacity);
        visibleTasks.forEach((task) => this.renderTaskCard(grid, task));
        while (grid.children.length < cardCapacity) {
            grid.createDiv({ cls: 'task-board-empty-cell' });
        }
    }
    renderTaskCard(container, task) {
        const property = getProperty(this.plugin.data.settings, task.propertyId);
        const card = container.createDiv({ cls: `task-card${task.completed ? ' is-completed' : ''}` });
        card.style.setProperty('--task-color', property.color);
        card.style.setProperty('--task-bg-opacity', String(this.plugin.data.settings.backgroundOpacity / 100));
        card.style.setProperty('--task-bg-overlay', String(this.plugin.data.settings.backgroundOverlay / 100));
        card.style.setProperty('--task-bg-blur', `${this.plugin.data.settings.backgroundBlur}px`);
        const typography = this.plugin.data.settings.cardTypography;
        const setTextStyle = (prefix, style) => { card.style.setProperty(`--task-${prefix}-size`, `${style.size}px`); card.style.setProperty(`--task-${prefix}-weight`, String(style.weight)); card.style.setProperty(`--task-${prefix}-italic`, style.italic ? 'italic' : 'normal'); card.style.setProperty(`--task-${prefix}-color`, style.color || 'inherit'); };
        setTextStyle('title', typography.title);
        setTextStyle('property', typography.property);
        setTextStyle('tags', typography.tags);
        setTextStyle('metrics', typography.metrics);
        setTextStyle('logs', typography.logs);
        const backgroundUrl = this.plugin.getTaskBackgroundUrl(task);
        if (backgroundUrl) {
            card.style.setProperty('--task-bg-image', `url("${backgroundUrl.replace(/"/g, '\\"')}")`);
            card.addClass('has-background-image');
        }
        const content = card.createDiv({ cls: 'task-card-content' });
        const titleRow = content.createDiv({ cls: 'task-card-title-row' });
        titleRow.createDiv({ text: task.title, cls: 'task-card-title' });
        titleRow.createDiv({ text: property.name, cls: 'task-card-type-label' });
        if (task.tags.length > 0) {
            const tags = content.createDiv({ cls: 'task-card-tags' });
            task.tags.slice(0, 4).forEach((tag) => tags.createSpan({ text: `#${tag}`, cls: 'task-board-tag' }));
        }
        const metrics = this.plugin.data.settings.metrics;
        if (metrics.length > 0) {
            const metricBox = content.createDiv({ cls: 'task-card-metrics' });
            metrics.forEach((metric) => {
                const label = metricBox.createEl('label', { cls: 'task-card-metric' });
                const checkbox = label.createEl('input', { type: 'checkbox' });
                checkbox.checked = Boolean(task.metrics[metric.id]);
                label.createSpan({ text: metric.name });
                checkbox.addEventListener('click', (event) => event.stopPropagation());
                checkbox.addEventListener('change', () => { const current = this.plugin.getTask(task.id); if (!current)
                    return; current.metrics[metric.id] = checkbox.checked; void this.plugin.saveTask(current).then(() => new obsidian_1.Notice(`指标“${metric.name}”已更新`)); });
            });
        }
        const logs = [...task.logs].sort((a, b) => b.editedAt - a.editedAt);
        const previewLogs = logs.slice(0, this.plugin.data.settings.cardLogCount);
        const logsContainer = content.createDiv({ cls: 'task-card-logs' });
        if (previewLogs.length === 0) {
            logsContainer.createDiv({ text: '还没有日志', cls: 'task-card-empty-log' });
        }
        else {
            previewLogs.forEach((log) => {
                const row = logsContainer.createDiv({ cls: 'task-card-log' });
                const status = this.plugin.data.settings.logStatuses.find((item) => item.id === log.statusId);
                row.style.setProperty('--task-log-status-color', status?.color || '#9ca3af');
                row.createDiv({ text: shortDate(log.editedAt), cls: 'task-card-log-time' });
                const logContent = row.createDiv({ text: log.content, cls: 'task-card-log-content' });
                let hoverTimer;
                let popup = null;
                row.addEventListener('mouseenter', () => { hoverTimer = window.setTimeout(() => { popup = document.createElement('div'); popup.className = 'task-card-log-popout'; popup.textContent = log.content; const rect = row.getBoundingClientRect(); popup.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 440))}px`; popup.style.top = `${Math.min(rect.bottom + 6, window.innerHeight - 280)}px`; document.body.appendChild(popup); }, 1000); });
                row.addEventListener('mouseleave', () => { if (hoverTimer !== undefined)
                    window.clearTimeout(hoverTimer); popup?.remove(); popup = null; });
            });
        }
        let didDrag = false;
        card.draggable = true;
        card.addEventListener('dragstart', (event) => {
            didDrag = true;
            card.addClass('is-dragging');
            event.dataTransfer?.setData('text/task-board-task-id', task.id);
            if (event.dataTransfer)
                event.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragover', (event) => {
            event.preventDefault();
            if (event.dataTransfer)
                event.dataTransfer.dropEffect = 'move';
            if (!card.classList.contains('is-dragging'))
                card.addClass('is-drag-over');
        });
        card.addEventListener('dragleave', () => card.removeClass('is-drag-over'));
        card.addEventListener('dragend', () => {
            card.removeClass('is-dragging');
            card.removeClass('is-drag-over');
        });
        card.addEventListener('drop', (event) => {
            event.preventDefault();
            card.removeClass('is-drag-over');
            const draggedId = event.dataTransfer?.getData('text/task-board-task-id');
            if (draggedId)
                void this.plugin.reorderVisibleTasks(draggedId, task.id);
        });
        card.addEventListener('dragend', () => {
            card.removeClass('is-dragging');
            card.removeClass('is-drag-over');
            window.setTimeout(() => { didDrag = false; }, 250);
        });
        card.addEventListener('click', () => {
            if (didDrag)
                return;
            new TaskModal(this.app, this.plugin, task.id).open();
        });
    }
}
class TaskModal extends obsidian_1.Modal {
    constructor(app, plugin, taskId) {
        super(app);
        this.plugin = plugin;
        this.taskId = taskId;
    }
    onOpen() { this.applyBackdropBlur(); this.modalEl.addClass('task-board-task-modal'); this.render(); }
    onClose() { this.contentEl.empty(); }
    applyBackdropBlur() {
        this.modalEl.parentElement?.querySelector('.modal-bg')?.classList.add('task-board-modal-backdrop');
    }
    render() {
        const task = this.plugin.getTask(this.taskId);
        const container = this.contentEl;
        container.empty();
        if (!task) {
            container.createDiv({ text: '任务不存在。' });
            return;
        }
        const property = getProperty(this.plugin.data.settings, task.propertyId);
        this.setTitle('编辑任务');
        // 编辑区使用独立的草稿值，只有点击“保存修改”才写回任务。
        // 这样可以避免其他控件触发刷新时，把尚未保存的名称/属性/标签覆盖掉。
        let draftTitle = task.title;
        let draftPropertyId = task.propertyId;
        let draftTags = [...task.tags];
        let draftMetrics = { ...task.metrics };
        const draftLogStatuses = Object.fromEntries(task.logs.map((log) => [log.id, log.statusId ?? '']));
        const header = container.createDiv({ cls: 'task-modal-header' });
        const headerText = header.createDiv({ cls: 'task-modal-header-text' });
        const titlePreview = headerText.createDiv({ text: task.title, cls: 'task-modal-title-preview' });
        const metaPreview = headerText.createDiv({ text: `${property.name} · 创建于 ${formatDate(task.createdAt)}`, cls: 'task-modal-meta' });
        const saveButton = header.createEl('button', { text: '保存修改', cls: 'mod-cta task-modal-save-button' });
        const settingsCard = container.createDiv({ cls: 'task-modal-settings-card' });
        const settingsHeader = settingsCard.createDiv({ cls: 'task-modal-settings-header' });
        settingsHeader.createDiv({ text: '任务设置', cls: 'task-modal-settings-title' });
        const expandButton = settingsHeader.createEl('button', { cls: 'task-modal-settings-edit-button', attr: { 'aria-label': '展开任务设置', title: '展开任务设置' } });
        (0, obsidian_1.setIcon)(expandButton, 'pencil');
        const editor = settingsCard.createDiv({ cls: 'task-modal-editor-v2 is-collapsed' });
        const collapseSettings = () => {
            editor.addClass('is-collapsed');
            expandButton.removeClass('is-hidden');
            expandButton.setAttribute('aria-label', '展开任务设置');
            expandButton.setAttribute('title', '展开任务设置');
        };
        const expandSettings = () => {
            editor.removeClass('is-collapsed');
            expandButton.addClass('is-hidden');
            expandButton.setAttribute('aria-label', '任务设置已展开');
            expandButton.setAttribute('title', '任务设置已展开');
        };
        expandButton.addEventListener('click', expandSettings);
        editor.createDiv({ text: '任务名称', cls: 'task-modal-section-label' });
        const titleInput = editor.createEl('input', { type: 'text', value: draftTitle, cls: 'task-modal-title-input' });
        titleInput.addEventListener('input', () => {
            draftTitle = titleInput.value;
            titlePreview.setText(draftTitle.trim() || '未命名任务');
        });
        editor.createDiv({ text: '任务属性', cls: 'task-modal-section-label' });
        const propertySelect = editor.createEl('select', { cls: 'task-modal-type-select' });
        this.plugin.data.settings.properties.forEach((item) => {
            const option = propertySelect.createEl('option', { value: item.id, text: item.name });
            option.selected = item.id === draftPropertyId;
        });
        propertySelect.addEventListener('change', () => {
            draftPropertyId = propertySelect.value;
            const selectedProperty = getProperty(this.plugin.data.settings, draftPropertyId);
            metaPreview.setText(`${selectedProperty.name} · 创建于 ${formatDate(task.createdAt)}`);
        });
        const statusRow = editor.createDiv({ cls: 'task-modal-status-row' });
        this.renderToggle(statusRow, '已完成', task.completed, (value) => {
            const currentTask = this.plugin.getTask(this.taskId);
            if (!currentTask)
                return;
            currentTask.completed = value;
            void this.plugin.saveTask(currentTask);
        });
        this.renderToggle(statusRow, '显示在任务界面', task.visibleOnBoard, (value) => {
            const currentTask = this.plugin.getTask(this.taskId);
            if (!currentTask)
                return;
            currentTask.visibleOnBoard = value;
            void this.plugin.saveTask(currentTask);
        });
        editor.createDiv({ text: '任务标签', cls: 'task-modal-section-label' });
        const tagsBox = editor.createDiv({ cls: 'task-modal-tag-options' });
        this.plugin.data.settings.tags.forEach((tag) => {
            const label = tagsBox.createEl('label', { cls: 'task-modal-tag-option' });
            const checkbox = label.createEl('input', { type: 'checkbox' });
            checkbox.checked = draftTags.includes(tag);
            label.createSpan({ text: tag });
            checkbox.addEventListener('change', () => {
                if (checkbox.checked) {
                    if (!draftTags.includes(tag))
                        draftTags.push(tag);
                }
                else {
                    draftTags = draftTags.filter((item) => item !== tag);
                }
            });
        });
        if (this.plugin.data.settings.metrics.length > 0) {
            editor.createDiv({ text: '任务指标', cls: 'task-modal-section-label' });
            const metricsBox = editor.createDiv({ cls: 'task-modal-tag-options' });
            this.plugin.data.settings.metrics.forEach((metric) => {
                const label = metricsBox.createEl('label', { cls: 'task-modal-tag-option' });
                const checkbox = label.createEl('input', { type: 'checkbox' });
                checkbox.checked = Boolean(draftMetrics[metric.id]);
                label.createSpan({ text: metric.name });
                checkbox.addEventListener('change', () => { draftMetrics[metric.id] = checkbox.checked; });
            });
        }
        const collapseIconRow = editor.createDiv({ cls: 'task-modal-collapse-row' });
        const collapseButton = collapseIconRow.createEl('button', { cls: 'task-modal-collapse-button', attr: { 'aria-label': '收起任务设置', title: '收起任务设置' } });
        const chevrons = collapseButton.createDiv({ cls: 'task-modal-collapse-chevrons' });
        for (let i = 0; i < 3; i += 1)
            chevrons.createSpan({ cls: 'task-modal-collapse-chevron' });
        collapseButton.addEventListener('click', collapseSettings);
        saveButton.addEventListener('click', () => {
            const currentTask = this.plugin.getTask(this.taskId);
            if (!currentTask) {
                new obsidian_1.Notice('任务不存在，无法保存');
                return;
            }
            currentTask.title = draftTitle.trim() || '未命名任务';
            currentTask.propertyId = draftPropertyId;
            currentTask.tags = uniqueStrings(draftTags);
            currentTask.metrics = { ...draftMetrics };
            currentTask.logs.forEach((log) => { log.statusId = draftLogStatuses[log.id] || undefined; });
            void this.plugin.saveTask(currentTask).then(() => { new obsidian_1.Notice('任务修改已保存'); this.render(); });
        });
        const logsHeader = container.createDiv({ cls: 'task-modal-logs-header' });
        logsHeader.createDiv({ text: '任务日志', cls: 'task-modal-section-title' });
        logsHeader.createDiv({ text: '按编辑时间由远到近排列', cls: 'task-modal-section-hint' });
        const logs = container.createDiv({ cls: 'task-modal-logs task-modal-history-plain' });
        const sortedLogs = [...task.logs].sort((a, b) => a.editedAt - b.editedAt);
        if (sortedLogs.length === 0) {
            logs.createDiv({ text: '暂无历史日志。', cls: 'task-modal-empty-logs' });
        }
        else {
            const historyText = sortedLogs.map((log) => `${formatDate(log.editedAt)}: ${log.content}`).join('\n\n');
            logs.createEl('pre', { text: historyText, cls: 'task-modal-history-text' });
        }
        const addLogBox = container.createDiv({ cls: 'task-modal-add-log' });
        addLogBox.createDiv({ text: '新增日志', cls: 'task-modal-section-label' });
        const newLogTextarea = addLogBox.createEl('textarea', {
            cls: 'task-modal-log-input',
            placeholder: '记录这次进展……',
        });
        const addLogButton = addLogBox.createEl('button', { text: '添加日志', cls: 'task-modal-secondary-button' });
        addLogButton.addEventListener('click', () => {
            const content = newLogTextarea.value.trim();
            if (!content)
                return new obsidian_1.Notice('请先输入日志内容');
            const now = Date.now();
            const currentTask = this.plugin.getTask(this.taskId);
            if (!currentTask)
                return;
            currentTask.logs.push({ id: createId('log'), content, editedAt: now });
            currentTask.updatedAt = now;
            void this.plugin.saveTask(currentTask).then(() => {
                new obsidian_1.Notice('日志已添加');
                this.render();
            });
        });
        const backgroundSection = container.createDiv({ cls: 'task-modal-background-section' });
        backgroundSection.createDiv({ text: '卡片背景图片', cls: 'task-modal-section-label' });
        backgroundSection.createDiv({ text: '背景图片会保存到当前 Vault 的 Task Board/Backgrounds 文件夹。设置中的透明度、模糊和遮罩强度会应用到所有任务卡片。', cls: 'task-modal-section-hint' });
        const backgroundRow = backgroundSection.createDiv({ cls: 'task-background-row' });
        const backgroundInput = backgroundRow.createEl('input', { type: 'file', cls: 'task-background-file-input' });
        backgroundInput.accept = 'image/*';
        const chooseImageButton = backgroundRow.createEl('button', { text: task.backgroundImagePath ? '更换背景图片' : '选择本地图片', cls: 'task-modal-secondary-button' });
        chooseImageButton.addEventListener('click', () => backgroundInput.click());
        backgroundInput.addEventListener('change', () => { const file = backgroundInput.files?.[0]; if (!file)
            return; void this.plugin.setTaskBackground(this.taskId, file).then(() => { new obsidian_1.Notice('任务背景图片已更新'); this.render(); }); });
        if (task.backgroundImagePath) {
            const url = this.plugin.getTaskBackgroundUrl(task);
            if (url) {
                const preview = backgroundSection.createDiv({ cls: 'task-background-preview' });
                preview.style.backgroundImage = `url("${url.replace(/"/g, '\\"')}")`;
            }
            const clearBackground = backgroundRow.createEl('button', { text: '移除背景', cls: 'task-modal-danger-link' });
            clearBackground.addEventListener('click', () => { void this.plugin.clearTaskBackground(this.taskId).then(() => { new obsidian_1.Notice('背景图片已移除'); this.render(); }); });
        }
        const bottom = container.createDiv({ cls: 'task-modal-bottom-actions' });
        const deleteButton = bottom.createEl('button', { text: '删除任务', cls: 'task-modal-danger-button' });
        deleteButton.addEventListener('click', () => {
            if (!window.confirm(`确定删除“${task.title}”吗？`))
                return;
            void this.plugin.deleteTask(this.taskId).then(() => this.close());
        });
    }
    renderToggle(container, text, value, onChange) {
        const label = container.createEl('label', { cls: 'task-modal-status-toggle' });
        const checkbox = label.createEl('input', { type: 'checkbox' });
        checkbox.checked = value;
        label.createSpan({ text });
        checkbox.addEventListener('change', () => onChange(checkbox.checked));
    }
    renderLog(container, log, draftStatuses) {
        const row = container.createDiv({ cls: 'task-modal-log-row' });
        const meta = row.createDiv({ cls: 'task-modal-log-meta' });
        const time = meta.createDiv({ text: formatDate(log.editedAt), cls: 'task-modal-log-time' });
        const actions = meta.createDiv({ cls: 'task-modal-log-actions' });
        const statusWrap = actions.createDiv({ cls: 'task-modal-log-status-wrap' });
        const statusButton = statusWrap.createEl('button', { cls: 'task-modal-log-status-button', attr: { title: '设置日志状态', 'aria-label': '设置日志状态' } });
        const selectedStatus = this.plugin.data.settings.logStatuses.find((item) => item.id === (draftStatuses[log.id] || log.statusId));
        statusButton.style.setProperty('--task-log-status-color', selectedStatus?.color || '#9ca3af');
        (0, obsidian_1.setIcon)(statusButton, 'circle-dot');
        const statusMenu = statusWrap.createDiv({ cls: 'task-modal-log-status-menu is-hidden' });
        this.plugin.data.settings.logStatuses.forEach((status) => { const option = statusMenu.createEl('button', { cls: 'task-modal-log-status-option', text: status.name }); option.style.setProperty('--task-log-status-color', status.color); option.addEventListener('click', () => { draftStatuses[log.id] = status.id; statusButton.style.setProperty('--task-log-status-color', status.color); statusMenu.addClass('is-hidden'); }); });
        statusButton.addEventListener('click', (event) => { event.stopPropagation(); statusMenu.toggleClass('is-hidden', !statusMenu.hasClass('is-hidden')); });
        const editButton = actions.createEl('button', { cls: 'task-modal-log-icon-button', attr: { 'aria-label': '编辑日志', title: '编辑日志' } });
        (0, obsidian_1.setIcon)(editButton, 'pencil');
        const deleteButton = actions.createEl('button', { cls: 'task-modal-log-icon-button task-modal-log-delete-button', attr: { 'aria-label': '删除日志', title: '删除日志' } });
        (0, obsidian_1.setIcon)(deleteButton, 'trash-2');
        const textarea = row.createEl('textarea', { cls: 'task-modal-log-textarea' });
        textarea.value = log.content;
        textarea.disabled = true;
        const resizeLogTextarea = () => {
            textarea.style.height = 'auto';
            const maxHeight = 82;
            textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
            textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
        };
        window.requestAnimationFrame(resizeLogTextarea);
        editButton.addEventListener('click', () => {
            if (textarea.disabled) {
                textarea.disabled = false;
                textarea.focus();
                resizeLogTextarea();
                editButton.empty();
                (0, obsidian_1.setIcon)(editButton, 'check');
                editButton.setAttribute('aria-label', '保存日志');
                editButton.setAttribute('title', '保存日志');
                editButton.addClass('is-saving');
                return;
            }
            const task = this.plugin.getTask(this.taskId);
            if (!task)
                return;
            const currentLog = task.logs.find((item) => item.id === log.id);
            if (!currentLog)
                return;
            const content = textarea.value.trim();
            if (!content)
                return new obsidian_1.Notice('日志不能为空');
            const now = Date.now();
            currentLog.content = content;
            currentLog.editedAt = now;
            task.updatedAt = now;
            void this.plugin.saveTask(task).then(() => {
                new obsidian_1.Notice('日志已保存');
                this.render();
            });
        });
        deleteButton.addEventListener('click', () => {
            if (!window.confirm('删除这条日志吗？'))
                return;
            const task = this.plugin.getTask(this.taskId);
            if (!task)
                return;
            task.logs = task.logs.filter((item) => item.id !== log.id);
            void this.plugin.saveTask(task).then(() => {
                new obsidian_1.Notice('日志已删除');
                this.render();
            });
        });
    }
}
class AllTasksModal extends obsidian_1.Modal {
    constructor(app, plugin) {
        super(app);
        this.plugin = plugin;
    }
    onOpen() {
        this.applyBackdropBlur();
        this.modalEl.addClass('task-board-all-tasks-modal');
        this.render();
    }
    onClose() { this.contentEl.empty(); }
    applyBackdropBlur() {
        this.modalEl.parentElement?.querySelector('.modal-bg')?.classList.add('task-board-modal-backdrop');
    }
    render() {
        const container = this.contentEl;
        container.empty();
        this.setTitle('显示所有任务');
        const search = container.createEl('input', {
            type: 'search',
            placeholder: '搜索任务名称、属性、标签……',
            cls: 'task-board-task-search',
        });
        const list = container.createDiv({ cls: 'task-all-list' });
        const draw = () => {
            list.empty();
            const keyword = search.value.trim().toLowerCase();
            const tasks = this.plugin.data.tasks.filter((task) => {
                if (!keyword)
                    return true;
                const property = getProperty(this.plugin.data.settings, task.propertyId);
                return [task.title, property.name, ...task.tags].join(' ').toLowerCase().includes(keyword);
            });
            const active = tasks.filter((task) => !task.completed);
            const completed = tasks.filter((task) => task.completed);
            this.renderSection(list, '任务', active);
            this.renderSection(list, '已完成任务', completed);
        };
        search.addEventListener('input', draw);
        draw();
    }
    renderSection(container, title, tasks) {
        const section = container.createDiv({ cls: 'task-all-section' });
        section.createDiv({ text: `${title} · ${tasks.length}`, cls: 'task-all-section-title' });
        if (tasks.length === 0) {
            section.createDiv({ text: '没有任务。', cls: 'task-modal-empty-logs' });
            return;
        }
        tasks.forEach((task) => {
            const property = getProperty(this.plugin.data.settings, task.propertyId);
            const row = section.createDiv({ cls: 'task-all-row' });
            row.style.setProperty('--task-color', property.color);
            const main = row.createDiv({ cls: 'task-all-row-main' });
            main.createDiv({ text: task.title, cls: 'task-all-row-title' });
            const meta = main.createDiv({ cls: 'task-all-row-meta' });
            meta.createSpan({ text: property.name });
            task.tags.forEach((tag) => meta.createSpan({ text: `#${tag}`, cls: 'task-board-tag' }));
            if (task.completed)
                meta.createSpan({ text: '已完成', cls: 'task-card-completed-badge' });
            const updated = main.createDiv({ text: `最近编辑 ${formatDate(task.updatedAt)}`, cls: 'task-all-row-time' });
            const showLabel = row.createEl('label', { cls: 'task-all-show-control' });
            showLabel.createSpan({ text: '显示' });
            const checkbox = showLabel.createEl('input', { type: 'checkbox' });
            checkbox.checked = task.visibleOnBoard;
            checkbox.addEventListener('click', (event) => event.stopPropagation());
            checkbox.addEventListener('change', () => {
                task.visibleOnBoard = checkbox.checked;
                void this.plugin.saveTask(task).then(() => this.render());
            });
            row.addEventListener('click', (event) => {
                const target = event.target;
                if (target === checkbox || target.closest('.task-all-show-control'))
                    return;
                this.close();
                new TaskModal(this.app, this.plugin, task.id).open();
            });
        });
    }
}
class MemoView extends obsidian_1.ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
        this.selectedTopicId = '';
    }
    getViewType() { return exports.VIEW_TYPE_MEMO; }
    getDisplayText() { return '备忘录'; }
    getIcon() { return 'notebook-pen'; }
    async onOpen() { this.render(); }
    async onClose() { this.contentEl.empty(); }
    render() {
        const root = this.contentEl;
        root.empty();
        root.addClass('task-memo-view');
        const header = root.createDiv({ cls: 'task-board-header' });
        const headerText = header.createDiv({ cls: 'task-board-header-text' });
        headerText.createEl('h2', { text: '备忘录', cls: 'task-board-heading' });
        headerText.createDiv({ text: '主题 → 多个笔记', cls: 'task-board-subtitle' });
        const actions = header.createDiv({ cls: 'task-board-header-actions' });
        const addTopic = actions.createEl('button', { text: '+ 添加主题', cls: 'task-board-secondary-button' });
        addTopic.addEventListener('click', () => {
            new TextInputModal(this.app, '添加主题', '输入主题名称', async (value) => {
                if (!value)
                    return;
                const now = Date.now();
                const topic = { id: createId('topic'), order: this.plugin.data.memoTopics.length, title: value, pinned: false, notes: [], createdAt: now, updatedAt: now };
                this.plugin.data.memoTopics.push(topic);
                this.selectedTopicId = topic.id;
                await this.plugin.savePluginData();
                this.render();
            }).open();
        });
        const layout = root.createDiv({ cls: 'task-memo-layout' });
        const topicsPane = layout.createDiv({ cls: 'task-memo-topics' });
        topicsPane.createDiv({ text: '主题', cls: 'task-memo-pane-title' });
        if (this.plugin.data.memoTopics.length === 0) {
            topicsPane.createDiv({ text: '还没有主题。', cls: 'task-modal-empty-logs' });
        }
        const sortedTopics = [...this.plugin.data.memoTopics].sort((a, b) => {
            if (a.pinned !== b.pinned)
                return a.pinned ? -1 : 1;
            return a.order - b.order;
        });
        sortedTopics.forEach((topic) => {
            const row = topicsPane.createDiv({ cls: `task-memo-topic-row${topic.id === this.selectedTopicId ? ' is-selected' : ''}${topic.pinned ? ' is-pinned' : ''}` });
            let didDrag = false;
            const titleRow = row.createDiv({ cls: 'task-memo-topic-title-row' });
            titleRow.createDiv({ text: topic.title, cls: 'task-memo-topic-title' });
            if (topic.pinned)
                titleRow.createSpan({ text: '📌', cls: 'task-memo-topic-pin' });
            row.createDiv({ text: `${topic.notes.length} 条笔记`, cls: 'task-memo-topic-count' });
            row.addEventListener('click', () => {
                if (didDrag)
                    return;
                this.selectedTopicId = topic.id;
                this.render();
            });
            row.draggable = true;
            row.addEventListener('dragstart', (event) => {
                event.stopPropagation();
                didDrag = true;
                row.addClass('is-dragging');
                event.dataTransfer?.setData('text/task-board-topic-id', topic.id);
                if (event.dataTransfer)
                    event.dataTransfer.effectAllowed = 'move';
            });
            row.addEventListener('dragover', (event) => {
                const draggedId = event.dataTransfer?.types.includes('text/task-board-topic-id');
                if (!draggedId)
                    return;
                event.preventDefault();
                row.addClass('is-drag-over');
                if (event.dataTransfer)
                    event.dataTransfer.dropEffect = 'move';
            });
            row.addEventListener('dragleave', () => row.removeClass('is-drag-over'));
            row.addEventListener('dragend', () => {
                row.removeClass('is-dragging');
                row.removeClass('is-drag-over');
                window.setTimeout(() => { didDrag = false; }, 250);
            });
            row.addEventListener('drop', (event) => {
                event.preventDefault();
                event.stopPropagation();
                row.removeClass('is-drag-over');
                const draggedId = event.dataTransfer?.getData('text/task-board-topic-id');
                if (draggedId)
                    void this.plugin.reorderMemoTopics(draggedId, topic.id);
            });
            row.addEventListener('contextmenu', (event) => {
                event.preventDefault();
                event.stopPropagation();
                this.showTopicContextMenu(event, topic);
            });
        });
        let topic = this.plugin.data.memoTopics.find((item) => item.id === this.selectedTopicId);
        if (!topic)
            topic = this.plugin.data.memoTopics[0];
        if (topic)
            this.selectedTopicId = topic.id;
        const notesPane = layout.createDiv({ cls: 'task-memo-notes' });
        const noteHeader = notesPane.createDiv({ cls: 'task-memo-notes-header' });
        noteHeader.createDiv({ text: topic?.title ?? '请选择主题', cls: 'task-memo-pane-title' });
        const addNote = noteHeader.createEl('button', { text: '+ 添加笔记', cls: 'task-board-secondary-button' });
        addNote.disabled = !topic;
        addNote.addEventListener('click', () => {
            if (!topic)
                return;
            const now = Date.now();
            const note = { id: createId('note'), order: 0, content: '', createdAt: now, updatedAt: now };
            note.order = topic.notes.length;
            topic.notes.push(note);
            topic.updatedAt = now;
            void this.plugin.savePluginData().then(() => {
                this.render();
                new MemoNoteModal(this.app, this.plugin, topic.id, note.id).open();
            });
        });
        if (topic) {
            const noteList = notesPane.createDiv({ cls: 'task-memo-note-list' });
            [...topic.notes]
                .sort((a, b) => a.order - b.order)
                .forEach((note) => {
                const card = noteList.createDiv({ cls: 'task-memo-note-card' });
                let didDrag = false;
                const firstLine = note.content.trim().split(/\r?\n/).find((line) => line.trim())?.trim() ?? '';
                card.createDiv({ text: firstLine ? firstLine.slice(0, 40) : '新笔记', cls: 'task-memo-note-title' });
                card.createDiv({ text: note.content || '还没有内容。', cls: 'task-memo-note-preview' });
                card.createDiv({ text: `创建于 ${formatDate(note.createdAt)} · 编辑于 ${formatDate(note.updatedAt)}`, cls: 'task-memo-note-time' });
                card.addEventListener('click', () => {
                    if (didDrag)
                        return;
                    new MemoNoteModal(this.app, this.plugin, topic.id, note.id).open();
                });
                card.draggable = true;
                card.addEventListener('dragstart', (event) => {
                    event.stopPropagation();
                    didDrag = true;
                    card.addClass('is-dragging');
                    event.dataTransfer?.setData('text/task-board-note-id', note.id);
                    event.dataTransfer?.setData('text/task-board-topic-id', topic.id);
                    if (event.dataTransfer)
                        event.dataTransfer.effectAllowed = 'move';
                });
                card.addEventListener('dragover', (event) => {
                    if (!event.dataTransfer?.types.includes('text/task-board-note-id'))
                        return;
                    event.preventDefault();
                    card.addClass('is-drag-over');
                    if (event.dataTransfer)
                        event.dataTransfer.dropEffect = 'move';
                });
                card.addEventListener('dragleave', () => card.removeClass('is-drag-over'));
                card.addEventListener('dragend', () => {
                    card.removeClass('is-dragging');
                    card.removeClass('is-drag-over');
                    window.setTimeout(() => { didDrag = false; }, 250);
                });
                card.addEventListener('drop', (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    card.removeClass('is-drag-over');
                    const draggedId = event.dataTransfer?.getData('text/task-board-note-id');
                    const sourceTopicId = event.dataTransfer?.getData('text/task-board-topic-id');
                    if (draggedId && sourceTopicId === topic.id) {
                        void this.plugin.reorderMemoNotes(topic.id, draggedId, note.id);
                    }
                });
                card.addEventListener('contextmenu', (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    this.showNoteContextMenu(event, topic, note);
                });
            });
        }
        else {
            notesPane.createDiv({ text: '先创建一个主题。', cls: 'task-memo-empty' });
        }
    }
    showTopicContextMenu(event, topic) {
        const menu = new obsidian_1.Menu();
        menu.addItem((item) => {
            item.setTitle(topic.pinned ? '取消固定' : 'Pin / 固定').onClick(async () => {
                topic.pinned = !topic.pinned;
                topic.updatedAt = Date.now();
                await this.plugin.savePluginData();
                this.render();
            });
        });
        menu.addItem((item) => {
            item.setTitle('重命名').onClick(() => {
                new TextInputModal(this.app, '重命名主题', '输入新的主题名称', async (value) => {
                    topic.title = value;
                    topic.updatedAt = Date.now();
                    await this.plugin.savePluginData();
                    this.render();
                }).open();
            });
        });
        menu.addItem((item) => {
            item.setTitle('添加笔记').onClick(() => {
                const now = Date.now();
                const note = { id: createId('note'), order: 0, content: '', createdAt: now, updatedAt: now };
                note.order = topic.notes.length;
                topic.notes.push(note);
                topic.updatedAt = now;
                void this.plugin.savePluginData().then(() => {
                    this.render();
                    new MemoNoteModal(this.app, this.plugin, topic.id, note.id).open();
                });
            });
        });
        menu.addItem((item) => {
            item.setTitle('删除主题').onClick(async () => {
                const ok = window.confirm(`确定删除主题“${topic.title}”及其中的 ${topic.notes.length} 条笔记吗？`);
                if (!ok)
                    return;
                this.plugin.data.memoTopics = this.plugin.data.memoTopics.filter((item) => item.id !== topic.id);
                if (this.selectedTopicId === topic.id)
                    this.selectedTopicId = '';
                await this.plugin.savePluginData();
                this.render();
                new obsidian_1.Notice('主题已删除');
            });
        });
        menu.showAtMouseEvent(event);
    }
    showNoteContextMenu(event, topic, note) {
        const menu = new obsidian_1.Menu();
        menu.addItem((item) => {
            item.setTitle('编辑笔记').onClick(() => new MemoNoteModal(this.app, this.plugin, topic.id, note.id).open());
        });
        menu.addItem((item) => {
            item.setTitle('删除笔记').onClick(async () => {
                const ok = window.confirm('确定删除这条笔记吗？');
                if (!ok)
                    return;
                topic.notes = topic.notes.filter((item) => item.id !== note.id);
                topic.updatedAt = Date.now();
                await this.plugin.savePluginData();
                this.render();
                new obsidian_1.Notice('笔记已删除');
            });
        });
        menu.showAtMouseEvent(event);
    }
}
class MemoNoteModal extends obsidian_1.Modal {
    constructor(app, plugin, topicId, noteId) {
        super(app);
        this.plugin = plugin;
        this.topicId = topicId;
        this.noteId = noteId;
    }
    onOpen() {
        this.applyBackdropBlur();
        this.modalEl.addClass('task-board-memo-note-modal');
        this.render();
    }
    onClose() { this.contentEl.empty(); }
    applyBackdropBlur() {
        this.modalEl.parentElement?.querySelector('.modal-bg')?.classList.add('task-board-modal-backdrop');
    }
    render() {
        const topic = this.plugin.data.memoTopics.find((item) => item.id === this.topicId);
        const note = topic?.notes.find((item) => item.id === this.noteId);
        if (!topic || !note) {
            this.contentEl.setText('笔记不存在。');
            return;
        }
        this.contentEl.empty();
        this.setTitle('编辑笔记');
        this.contentEl.createDiv({ text: topic.title, cls: 'task-modal-meta' });
        const textarea = this.contentEl.createEl('textarea', { cls: 'task-memo-note-editor', placeholder: '记录你的想法……' });
        textarea.value = note.content;
        const meta = this.contentEl.createDiv({ text: `创建于 ${formatDate(note.createdAt)} · 上次编辑 ${formatDate(note.updatedAt)}`, cls: 'task-modal-meta' });
        const actions = this.contentEl.createDiv({ cls: 'task-modal-bottom-actions' });
        const save = actions.createEl('button', { text: '保存', cls: 'mod-cta' });
        save.addEventListener('click', () => {
            note.content = textarea.value;
            note.updatedAt = Date.now();
            topic.updatedAt = note.updatedAt;
            void this.plugin.savePluginData().then(() => {
                this.plugin.refreshViews();
                new obsidian_1.Notice('笔记已保存');
                meta.setText(`创建于 ${formatDate(note.createdAt)} · 上次编辑 ${formatDate(note.updatedAt)}`);
            });
        });
    }
}
class TextInputModal extends obsidian_1.Modal {
    constructor(app, title, placeholder, onSubmit) {
        super(app);
        this.title = title;
        this.placeholder = placeholder;
        this.onSubmit = onSubmit;
    }
    onOpen() {
        this.setTitle(this.title);
        const input = this.contentEl.createEl('input', { type: 'text', placeholder: this.placeholder });
        input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                void this.submit(input.value);
            }
        });
        const actions = this.contentEl.createDiv({ cls: 'task-modal-bottom-actions' });
        const cancel = actions.createEl('button', { text: '取消' });
        const ok = actions.createEl('button', { text: '确定', cls: 'mod-cta' });
        cancel.addEventListener('click', () => this.close());
        ok.addEventListener('click', () => void this.submit(input.value));
        window.setTimeout(() => input.focus(), 0);
    }
    onClose() { this.contentEl.empty(); }
    async submit(value) {
        const clean = value.trim();
        if (!clean) {
            new obsidian_1.Notice('请输入内容');
            return;
        }
        await this.onSubmit(clean);
        this.close();
    }
}
class StatsView extends obsidian_1.ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.activeTab = 'tags';
        this.selectedTagMetricFilter = '';
        this.plugin = plugin;
    }
    getViewType() { return exports.VIEW_TYPE_STATS; }
    getDisplayText() { return '任务统计'; }
    getIcon() { return 'table-properties'; }
    async onOpen() { this.render(); }
    async onClose() { this.contentEl.empty(); }
    render() {
        const root = this.contentEl;
        root.empty();
        root.addClass('task-stats-view');
        const header = root.createDiv({ cls: 'task-board-header' });
        const ht = header.createDiv({ cls: 'task-board-header-text' });
        ht.createEl('h2', { text: '任务统计', cls: 'task-board-heading' });
        ht.createDiv({ text: '按任务标签或任务指标查看统计结果。', cls: 'task-board-subtitle' });
        const sb = header.createEl('button', { text: '打开设置', cls: 'task-board-secondary-button' });
        sb.addEventListener('click', () => new obsidian_1.Notice('请打开 设置 → 第三方插件 → Jobs'));
        const tabs = root.createDiv({ cls: 'task-stats-tabs' });
        const t = tabs.createEl('button', { text: '任务标签', cls: `task-stats-tab${this.activeTab === 'tags' ? ' is-active' : ''}` });
        const m = tabs.createEl('button', { text: '任务指标', cls: `task-stats-tab${this.activeTab === 'metrics' ? ' is-active' : ''}` });
        t.addEventListener('click', () => { this.activeTab = 'tags'; this.render(); });
        m.addEventListener('click', () => { this.activeTab = 'metrics'; this.render(); });
        if (this.activeTab === 'tags')
            this.renderTagStats(root);
        else
            this.renderMetricStats(root);
    }
    renderDimensionTable(root, dimensions, isMetric) {
        const table = root.createEl('table', { cls: 'task-stats-table' });
        const head = table.createEl('thead').createEl('tr');
        const taskHeader = head.createEl('th', { cls: 'task-stats-task-filter-header' });
        taskHeader.createSpan({ text: '任务' });
        let filteredTasks = [...this.plugin.data.tasks];
        if (!isMetric) {
            const filter = taskHeader.createEl('select', { cls: 'task-stats-metric-filter', attr: { 'aria-label': '按任务指标筛选' } });
            filter.createEl('option', { value: '', text: '全部任务' });
            this.plugin.data.settings.metrics.forEach((metric) => filter.createEl('option', { value: metric.id, text: metric.name }));
            filter.value = this.selectedTagMetricFilter;
            if (filter.value)
                filteredTasks = filteredTasks.filter((task) => Boolean(task.metrics[filter.value]));
            filter.addEventListener('change', () => { this.selectedTagMetricFilter = filter.value; this.render(); });
        }
        dimensions.forEach((dimension) => head.createEl('th', { text: dimension.name }));
        const body = table.createEl('tbody');
        const totals = new Map();
        dimensions.forEach((dimension) => totals.set(dimension.id, 0));
        filteredTasks.forEach((task) => {
            const tr = body.createEl('tr');
            tr.createEl('td', { text: task.title, cls: 'task-stats-task-name' });
            dimensions.forEach((dimension) => {
                const key = isMetric ? dimension.id.slice('metric:'.length) : dimension.id.slice('tag:'.length);
                const checked = isMetric ? Boolean(task.metrics[key]) : task.tags.includes(key);
                if (checked)
                    totals.set(dimension.id, (totals.get(dimension.id) || 0) + 1);
                tr.createEl('td', { text: checked ? '✓' : '', cls: 'task-stats-value-cell' });
            });
        });
        if (!filteredTasks.length) {
            const td = body.createEl('td', { text: '暂无任务。' });
            td.colSpan = Math.max(1, dimensions.length + 1);
        }
        const total = body.createEl('tr', { cls: 'task-stats-total-row' });
        total.createEl('td', { text: '总计' });
        dimensions.forEach((dimension) => {
            total.createEl('td', { text: String(totals.get(dimension.id) || 0), cls: 'task-stats-value-cell' });
        });
        if (!dimensions.length) {
            const td = body.createEl('td', { text: '请在插件设置的“统计表列”中勾选需要显示的维度。' });
            td.colSpan = 2;
        }
    }
    renderTagStats(root) {
        const dimensions = this.plugin.data.settings.statsColumns
            .filter((id) => id.startsWith('tag:'))
            .map((id) => ({ id, name: id.slice('tag:'.length) }));
        this.renderDimensionTable(root, dimensions, false);
    }
    renderMetricStats(root) {
        const dimensions = this.plugin.data.settings.statsColumns
            .filter((id) => id.startsWith('metric:'))
            .map((id) => {
            const metricId = id.slice('metric:'.length);
            const metric = this.plugin.data.settings.metrics.find((item) => item.id === metricId);
            return metric ? { id, name: metric.name } : null;
        })
            .filter((item) => Boolean(item));
        this.renderDimensionTable(root, dimensions, true);
    }
}
