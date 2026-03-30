/**
 * Store 持久化层测试
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Store } from "../src/store.js";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

describe("Store", () => {
  let store: Store;
  let dbPath: string;

  beforeEach(() => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "expense-store-test-"));
    dbPath = path.join(tmpDir, "test.db");
    store = new Store(dbPath);
  });

  afterEach(() => {
    store.close();
    const dir = path.dirname(dbPath);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  // ─── 安装记录测试 ──────────────────────────────────────

  describe("saveInstallation / getInstallation", () => {
    it("保存并读取安装记录", () => {
      const inst = {
        id: "inst-001",
        hubUrl: "https://hub.example.com",
        appId: "app-001",
        botId: "bot-001",
        appToken: "token-001",
        webhookSecret: "secret-001",
        createdAt: "2025-01-01T00:00:00.000Z",
      };

      store.saveInstallation(inst);
      const result = store.getInstallation("inst-001");

      expect(result).toBeDefined();
      expect(result!.id).toBe("inst-001");
      expect(result!.hubUrl).toBe("https://hub.example.com");
      expect(result!.appToken).toBe("token-001");
    });

    it("查询不存在的安装记录返回 undefined", () => {
      const result = store.getInstallation("nonexistent");
      expect(result).toBeUndefined();
    });

    it("更新已有的安装记录", () => {
      const inst = {
        id: "inst-001",
        hubUrl: "https://hub.example.com",
        appId: "app-001",
        botId: "bot-001",
        appToken: "old-token",
        webhookSecret: "old-secret",
      };

      store.saveInstallation(inst);
      store.saveInstallation({ ...inst, appToken: "new-token", webhookSecret: "new-secret" });

      const result = store.getInstallation("inst-001");
      expect(result!.appToken).toBe("new-token");
      expect(result!.webhookSecret).toBe("new-secret");
    });
  });

  describe("getAllInstallations", () => {
    it("返回所有安装记录", () => {
      store.saveInstallation({
        id: "inst-001", hubUrl: "https://hub.test", appId: "app-001",
        botId: "bot-001", appToken: "t1", webhookSecret: "s1",
      });
      store.saveInstallation({
        id: "inst-002", hubUrl: "https://hub.test", appId: "app-002",
        botId: "bot-002", appToken: "t2", webhookSecret: "s2",
      });

      const all = store.getAllInstallations();
      expect(all).toHaveLength(2);
    });

    it("空数据库返回空数组", () => {
      const all = store.getAllInstallations();
      expect(all).toEqual([]);
    });
  });

  // ─── 支出记录测试 ──────────────────────────────────────

  describe("addExpense / getExpenseById", () => {
    it("添加并读取支出记录", () => {
      const expense = store.addExpense({
        installationId: "inst-001",
        userId: "user-001",
        amount: 25.5,
        category: "餐饮",
        description: "午餐",
        date: "2026-03-15",
      });

      expect(expense.id).toBeGreaterThan(0);
      expect(expense.amount).toBe(25.5);
      expect(expense.category).toBe("餐饮");
      expect(expense.description).toBe("午餐");
      expect(expense.date).toBe("2026-03-15");

      const fetched = store.getExpenseById(expense.id);
      expect(fetched).toBeDefined();
      expect(fetched!.amount).toBe(25.5);
    });

    it("默认分类为其他", () => {
      const expense = store.addExpense({
        installationId: "inst-001",
        userId: "user-001",
        amount: 10,
        category: "其他",
        description: "杂项",
        date: "2026-03-15",
      });

      expect(expense.category).toBe("其他");
    });
  });

  describe("listExpensesByMonth", () => {
    it("按月份查询支出记录", () => {
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 10, category: "餐饮", description: "早餐", date: "2026-03-01",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 20, category: "交通", description: "地铁", date: "2026-03-15",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 30, category: "餐饮", description: "晚餐", date: "2026-04-01",
      });

      const marchExpenses = store.listExpensesByMonth("inst-001", "user-001", "2026-03");
      expect(marchExpenses).toHaveLength(2);

      const aprilExpenses = store.listExpensesByMonth("inst-001", "user-001", "2026-04");
      expect(aprilExpenses).toHaveLength(1);
    });

    it("不同用户的记录互相隔离", () => {
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 10, category: "餐饮", description: "早餐", date: "2026-03-01",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-002",
        amount: 20, category: "交通", description: "地铁", date: "2026-03-01",
      });

      const user1 = store.listExpensesByMonth("inst-001", "user-001", "2026-03");
      expect(user1).toHaveLength(1);
      expect(user1[0].amount).toBe(10);
    });
  });

  describe("listRecentExpenses", () => {
    it("查询最近 N 条记录", () => {
      for (let i = 1; i <= 5; i++) {
        store.addExpense({
          installationId: "inst-001", userId: "user-001",
          amount: i * 10, category: "餐饮", description: `第${i}笔`, date: `2026-03-0${i}`,
        });
      }

      const recent = store.listRecentExpenses("inst-001", "user-001", 3);
      expect(recent).toHaveLength(3);
      // 按日期倒序，最新的在前
      expect(recent[0].date).toBe("2026-03-05");
    });
  });

  describe("deleteExpense", () => {
    it("成功删除自己的支出记录", () => {
      const expense = store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 50, category: "娱乐", description: "电影票", date: "2026-03-20",
      });

      const deleted = store.deleteExpense(expense.id, "inst-001", "user-001");
      expect(deleted).toBe(true);

      const fetched = store.getExpenseById(expense.id);
      expect(fetched).toBeUndefined();
    });

    it("不能删除其他用户的记录", () => {
      const expense = store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 50, category: "娱乐", description: "电影票", date: "2026-03-20",
      });

      const deleted = store.deleteExpense(expense.id, "inst-001", "user-002");
      expect(deleted).toBe(false);
    });

    it("删除不存在的记录返回 false", () => {
      const deleted = store.deleteExpense(9999, "inst-001", "user-001");
      expect(deleted).toBe(false);
    });
  });

  describe("getMonthlyReport", () => {
    it("返回月度总支出和分类占比", () => {
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 100, category: "餐饮", description: "聚餐", date: "2026-03-10",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 50, category: "餐饮", description: "外卖", date: "2026-03-15",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 200, category: "购物", description: "衣服", date: "2026-03-20",
      });

      const report = store.getMonthlyReport("inst-001", "user-001", "2026-03");
      expect(report.total).toBe(350);
      expect(report.categories).toHaveLength(2);
      // 按金额降序，购物在前
      expect(report.categories[0].category).toBe("购物");
      expect(report.categories[0].amount).toBe(200);
      expect(report.categories[1].category).toBe("餐饮");
      expect(report.categories[1].amount).toBe(150);
    });

    it("无记录时 total 为 0", () => {
      const report = store.getMonthlyReport("inst-001", "user-001", "2026-03");
      expect(report.total).toBe(0);
      expect(report.categories).toHaveLength(0);
    });
  });

  describe("getCategoryReport", () => {
    beforeEach(() => {
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 100, category: "餐饮", description: "聚餐", date: "2026-03-10",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 200, category: "购物", description: "衣服", date: "2026-03-20",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 50, category: "餐饮", description: "早餐", date: "2026-04-01",
      });
    });

    it("按月份统计分类", () => {
      const categories = store.getCategoryReport("inst-001", "user-001", "2026-03");
      expect(categories).toHaveLength(2);
    });

    it("不传月份则统计全部", () => {
      const categories = store.getCategoryReport("inst-001", "user-001");
      expect(categories).toHaveLength(2);
      // 餐饮 = 100 + 50 = 150，购物 = 200
      const food = categories.find((c) => c.category === "餐饮");
      expect(food!.amount).toBe(150);
      expect(food!.count).toBe(2);
    });
  });

  describe("searchExpenses", () => {
    it("模糊搜索支出记录", () => {
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 30, category: "餐饮", description: "麦当劳午餐", date: "2026-03-10",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 25, category: "餐饮", description: "星巴克咖啡", date: "2026-03-11",
      });
      store.addExpense({
        installationId: "inst-001", userId: "user-001",
        amount: 100, category: "购物", description: "淘宝买书", date: "2026-03-12",
      });

      const results = store.searchExpenses("inst-001", "user-001", "午餐");
      expect(results).toHaveLength(1);
      expect(results[0].description).toBe("麦当劳午餐");
    });

    it("搜索不到结果返回空数组", () => {
      const results = store.searchExpenses("inst-001", "user-001", "不存在的描述");
      expect(results).toEqual([]);
    });
  });
});
