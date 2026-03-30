/**
 * SQLite 持久化存储层（基于 better-sqlite3）
 */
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
export declare class Store {
    private db;
    constructor(dbPath: string);
    /** 创建所需的数据表 */
    private initTables;
    /** 保存或更新安装记录 */
    saveInstallation(inst: Installation): void;
    /** 根据 ID 获取单条安装记录 */
    getInstallation(id: string): Installation | undefined;
    /** 获取所有安装记录 */
    getAllInstallations(): Installation[];
    /** 将数据库行映射为 Installation 对象 */
    private rowToInstallation;
    /** 添加支出记录 */
    addExpense(expense: Omit<Expense, "id" | "createdAt">): Expense;
    /** 根据 ID 获取支出记录 */
    getExpenseById(id: number): Expense | undefined;
    /** 按月份查询支出记录（月份格式：YYYY-MM） */
    listExpensesByMonth(installationId: string, userId: string, month: string): Expense[];
    /** 查询最近 N 条支出记录 */
    listRecentExpenses(installationId: string, userId: string, count: number): Expense[];
    /** 删除支出记录（需要验证用户归属） */
    deleteExpense(id: number, installationId: string, userId: string): boolean;
    /** 按月统计总支出和分类占比 */
    getMonthlyReport(installationId: string, userId: string, month: string): {
        total: number;
        categories: {
            category: string;
            amount: number;
            count: number;
        }[];
    };
    /** 按分类统计支出 */
    getCategoryReport(installationId: string, userId: string, month?: string): {
        category: string;
        amount: number;
        count: number;
    }[];
    /** 模糊搜索支出记录 */
    searchExpenses(installationId: string, userId: string, keyword: string): Expense[];
    /** 将数据库行映射为 Expense 对象 */
    private rowToExpense;
    /** 关闭数据库连接 */
    close(): void;
}
//# sourceMappingURL=store.d.ts.map