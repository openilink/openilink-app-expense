/**
 * SQLite 持久化存储层（基于 better-sqlite3）
 */
import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
/** 数据库存储管理器 */
export class Store {
    db;
    constructor(dbPath) {
        // 内存数据库不需要创建目录
        if (dbPath !== ":memory:") {
            const dir = path.dirname(dbPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
        }
        this.db = new Database(dbPath);
        this.db.pragma("journal_mode = WAL");
        this.initTables();
    }
    /** 创建所需的数据表 */
    initTables() {
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS installations (
        id            TEXT PRIMARY KEY,
        hub_url       TEXT NOT NULL,
        app_id        TEXT NOT NULL,
        bot_id        TEXT NOT NULL,
        app_token     TEXT NOT NULL,
        webhook_secret TEXT NOT NULL,
        created_at    TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS expenses (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        installation_id TEXT NOT NULL,
        user_id         TEXT NOT NULL,
        amount          REAL NOT NULL,
        category        TEXT NOT NULL DEFAULT '其他',
        description     TEXT NOT NULL DEFAULT '',
        date            TEXT NOT NULL,
        created_at      TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
    }
    // ─── 安装记录操作 ──────────────────────────────────────
    /** 保存或更新安装记录 */
    saveInstallation(inst) {
        const stmt = this.db.prepare(`
      INSERT INTO installations (id, hub_url, app_id, bot_id, app_token, webhook_secret, created_at)
      VALUES (@id, @hubUrl, @appId, @botId, @appToken, @webhookSecret, @createdAt)
      ON CONFLICT(id) DO UPDATE SET
        hub_url        = excluded.hub_url,
        app_id         = excluded.app_id,
        bot_id         = excluded.bot_id,
        app_token      = excluded.app_token,
        webhook_secret = excluded.webhook_secret
    `);
        stmt.run({
            id: inst.id,
            hubUrl: inst.hubUrl,
            appId: inst.appId,
            botId: inst.botId,
            appToken: inst.appToken,
            webhookSecret: inst.webhookSecret,
            createdAt: inst.createdAt || new Date().toISOString(),
        });
    }
    /** 根据 ID 获取单条安装记录 */
    getInstallation(id) {
        const row = this.db
            .prepare("SELECT * FROM installations WHERE id = ?")
            .get(id);
        if (!row)
            return undefined;
        return this.rowToInstallation(row);
    }
    /** 获取所有安装记录 */
    getAllInstallations() {
        const rows = this.db
            .prepare("SELECT * FROM installations ORDER BY created_at DESC")
            .all();
        return rows.map((row) => this.rowToInstallation(row));
    }
    /** 将数据库行映射为 Installation 对象 */
    rowToInstallation(row) {
        return {
            id: row.id,
            hubUrl: row.hub_url,
            appId: row.app_id,
            botId: row.bot_id,
            appToken: row.app_token,
            webhookSecret: row.webhook_secret,
            createdAt: row.created_at,
        };
    }
    // ─── 支出记录操作 ──────────────────────────────────────
    /** 添加支出记录 */
    addExpense(expense) {
        const stmt = this.db.prepare(`
      INSERT INTO expenses (installation_id, user_id, amount, category, description, date)
      VALUES (@installationId, @userId, @amount, @category, @description, @date)
    `);
        const result = stmt.run({
            installationId: expense.installationId,
            userId: expense.userId,
            amount: expense.amount,
            category: expense.category,
            description: expense.description,
            date: expense.date,
        });
        return this.getExpenseById(Number(result.lastInsertRowid));
    }
    /** 根据 ID 获取支出记录 */
    getExpenseById(id) {
        const row = this.db
            .prepare("SELECT * FROM expenses WHERE id = ?")
            .get(id);
        if (!row)
            return undefined;
        return this.rowToExpense(row);
    }
    /** 按月份查询支出记录（月份格式：YYYY-MM） */
    listExpensesByMonth(installationId, userId, month) {
        const rows = this.db
            .prepare(`SELECT * FROM expenses
         WHERE installation_id = ? AND user_id = ? AND date LIKE ?
         ORDER BY date DESC, id DESC`)
            .all(installationId, userId, `${month}%`);
        return rows.map((row) => this.rowToExpense(row));
    }
    /** 查询最近 N 条支出记录 */
    listRecentExpenses(installationId, userId, count) {
        const rows = this.db
            .prepare(`SELECT * FROM expenses
         WHERE installation_id = ? AND user_id = ?
         ORDER BY date DESC, id DESC
         LIMIT ?`)
            .all(installationId, userId, count);
        return rows.map((row) => this.rowToExpense(row));
    }
    /** 删除支出记录（需要验证用户归属） */
    deleteExpense(id, installationId, userId) {
        const result = this.db
            .prepare("DELETE FROM expenses WHERE id = ? AND installation_id = ? AND user_id = ?")
            .run(id, installationId, userId);
        return result.changes > 0;
    }
    /** 按月统计总支出和分类占比 */
    getMonthlyReport(installationId, userId, month) {
        // 总支出
        const totalRow = this.db
            .prepare(`SELECT COALESCE(SUM(amount), 0) AS total
         FROM expenses
         WHERE installation_id = ? AND user_id = ? AND date LIKE ?`)
            .get(installationId, userId, `${month}%`);
        // 分类统计
        const categoryRows = this.db
            .prepare(`SELECT category, SUM(amount) AS amount, COUNT(*) AS count
         FROM expenses
         WHERE installation_id = ? AND user_id = ? AND date LIKE ?
         GROUP BY category
         ORDER BY amount DESC`)
            .all(installationId, userId, `${month}%`);
        return {
            total: totalRow.total,
            categories: categoryRows,
        };
    }
    /** 按分类统计支出 */
    getCategoryReport(installationId, userId, month) {
        if (month) {
            return this.db
                .prepare(`SELECT category, SUM(amount) AS amount, COUNT(*) AS count
           FROM expenses
           WHERE installation_id = ? AND user_id = ? AND date LIKE ?
           GROUP BY category
           ORDER BY amount DESC`)
                .all(installationId, userId, `${month}%`);
        }
        return this.db
            .prepare(`SELECT category, SUM(amount) AS amount, COUNT(*) AS count
         FROM expenses
         WHERE installation_id = ? AND user_id = ?
         GROUP BY category
         ORDER BY amount DESC`)
            .all(installationId, userId);
    }
    /** 模糊搜索支出记录 */
    searchExpenses(installationId, userId, keyword) {
        const rows = this.db
            .prepare(`SELECT * FROM expenses
         WHERE installation_id = ? AND user_id = ? AND description LIKE ?
         ORDER BY date DESC, id DESC`)
            .all(installationId, userId, `%${keyword}%`);
        return rows.map((row) => this.rowToExpense(row));
    }
    /** 将数据库行映射为 Expense 对象 */
    rowToExpense(row) {
        return {
            id: row.id,
            installationId: row.installation_id,
            userId: row.user_id,
            amount: row.amount,
            category: row.category,
            description: row.description,
            date: row.date,
            createdAt: row.created_at,
        };
    }
    /** 关闭数据库连接 */
    close() {
        this.db.close();
    }
}
//# sourceMappingURL=store.js.map