/**
 * SQLite 持久化存储层（基于 better-sqlite3）
 */

import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import type { Installation } from "./hub/types.js";

/** 支出记录 */
export interface Expense {
  /** 主键 ID */
  id: number;
  /** 安装实例 ID */
  installationId: string;
  /** 用户 ID */
  userId: string;
  /** 金额 */
  amount: number;
  /** 分类，默认"其他" */
  category: string;
  /** 描述 */
  description: string;
  /** 日期（YYYY-MM-DD） */
  date: string;
  /** 创建时间 */
  createdAt: string;
}

/** 数据库存储管理器 */
export class Store {
  private db: Database.Database;

  constructor(dbPath: string) {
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
  private initTables(): void {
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

    // 为常用查询组合创建索引，加速按用户+日期的筛选
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_expenses_user ON expenses(installation_id, user_id, date);
    `);
  }

  // ─── 安装记录操作 ──────────────────────────────────────

  /** 保存或更新安装记录 */
  saveInstallation(inst: Installation): void {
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
  getInstallation(id: string): Installation | undefined {
    const row = this.db
      .prepare("SELECT * FROM installations WHERE id = ?")
      .get(id) as Record<string, string> | undefined;

    if (!row) return undefined;
    return this.rowToInstallation(row);
  }

  /** 获取所有安装记录 */
  getAllInstallations(): Installation[] {
    const rows = this.db
      .prepare("SELECT * FROM installations ORDER BY created_at DESC")
      .all() as Record<string, string>[];

    return rows.map((row) => this.rowToInstallation(row));
  }

  /** 将数据库行映射为 Installation 对象 */
  private rowToInstallation(row: Record<string, string>): Installation {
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
  addExpense(expense: Omit<Expense, "id" | "createdAt">): Expense {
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

    return this.getExpenseById(Number(result.lastInsertRowid))!;
  }

  /** 根据 ID 获取支出记录 */
  getExpenseById(id: number): Expense | undefined {
    const row = this.db
      .prepare("SELECT * FROM expenses WHERE id = ?")
      .get(id) as Record<string, any> | undefined;

    if (!row) return undefined;
    return this.rowToExpense(row);
  }

  /** 按月份查询支出记录（月份格式：YYYY-MM） */
  listExpensesByMonth(installationId: string, userId: string, month: string): Expense[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM expenses
         WHERE installation_id = ? AND user_id = ? AND date LIKE ?
         ORDER BY date DESC, id DESC`,
      )
      .all(installationId, userId, `${month}%`) as Record<string, any>[];

    return rows.map((row) => this.rowToExpense(row));
  }

  /** 查询最近 N 条支出记录 */
  listRecentExpenses(installationId: string, userId: string, count: number): Expense[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM expenses
         WHERE installation_id = ? AND user_id = ?
         ORDER BY date DESC, id DESC
         LIMIT ?`,
      )
      .all(installationId, userId, count) as Record<string, any>[];

    return rows.map((row) => this.rowToExpense(row));
  }

  /** 删除支出记录（需要验证用户归属） */
  deleteExpense(id: number, installationId: string, userId: string): boolean {
    const result = this.db
      .prepare("DELETE FROM expenses WHERE id = ? AND installation_id = ? AND user_id = ?")
      .run(id, installationId, userId);

    return result.changes > 0;
  }

  /** 按月统计总支出和分类占比 */
  getMonthlyReport(
    installationId: string,
    userId: string,
    month: string,
  ): { total: number; categories: { category: string; amount: number; count: number }[] } {
    // 总支出
    const totalRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) AS total
         FROM expenses
         WHERE installation_id = ? AND user_id = ? AND date LIKE ?`,
      )
      .get(installationId, userId, `${month}%`) as { total: number };

    // 分类统计
    const categoryRows = this.db
      .prepare(
        `SELECT category, SUM(amount) AS amount, COUNT(*) AS count
         FROM expenses
         WHERE installation_id = ? AND user_id = ? AND date LIKE ?
         GROUP BY category
         ORDER BY amount DESC`,
      )
      .all(installationId, userId, `${month}%`) as { category: string; amount: number; count: number }[];

    return {
      total: totalRow.total,
      categories: categoryRows,
    };
  }

  /** 按分类统计支出 */
  getCategoryReport(
    installationId: string,
    userId: string,
    month?: string,
  ): { category: string; amount: number; count: number }[] {
    if (month) {
      return this.db
        .prepare(
          `SELECT category, SUM(amount) AS amount, COUNT(*) AS count
           FROM expenses
           WHERE installation_id = ? AND user_id = ? AND date LIKE ?
           GROUP BY category
           ORDER BY amount DESC`,
        )
        .all(installationId, userId, `${month}%`) as { category: string; amount: number; count: number }[];
    }

    return this.db
      .prepare(
        `SELECT category, SUM(amount) AS amount, COUNT(*) AS count
         FROM expenses
         WHERE installation_id = ? AND user_id = ?
         GROUP BY category
         ORDER BY amount DESC`,
      )
      .all(installationId, userId) as { category: string; amount: number; count: number }[];
  }

  /** 模糊搜索支出记录 */
  searchExpenses(installationId: string, userId: string, keyword: string): Expense[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM expenses
         WHERE installation_id = ? AND user_id = ? AND description LIKE ?
         ORDER BY date DESC, id DESC`,
      )
      .all(installationId, userId, `%${keyword}%`) as Record<string, any>[];

    return rows.map((row) => this.rowToExpense(row));
  }

  /** 将数据库行映射为 Expense 对象 */
  private rowToExpense(row: Record<string, any>): Expense {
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
  close(): void {
    this.db.close();
  }
}
