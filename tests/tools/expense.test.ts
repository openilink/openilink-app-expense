/**
 * 记账工具测试 — 6 个工具的完整测试
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createExpenseTools } from "../../src/tools/expense.js";
import { Store } from "../../src/store.js";
import type { ToolContext } from "../../src/hub/types.js";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

/** 构建 ToolContext */
function makeCtx(args: Record<string, unknown>): ToolContext {
  return {
    installationId: "inst-001",
    botId: "bot-001",
    userId: "user-001",
    traceId: "trace-001",
    args,
  };
}

describe("expenseTools", () => {
  let store: Store;
  let dbPath: string;

  beforeEach(() => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "expense-tools-test-"));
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

  it("定义了 6 个工具", () => {
    const tools = createExpenseTools(store);
    expect(tools.definitions).toHaveLength(6);
    expect(tools.definitions.map((d) => d.name)).toEqual([
      "add_expense",
      "list_expenses",
      "delete_expense",
      "monthly_report",
      "category_report",
      "search_expenses",
    ]);
  });

  describe("add_expense", () => {
    it("成功添加支出记录", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("add_expense")!;

      const result = await handler(makeCtx({
        amount: 25.5,
        description: "午餐",
        category: "餐饮",
        date: "2026-03-15",
      }));

      expect(result).toContain("25.50");
      expect(result).toContain("午餐");
      expect(result).toContain("餐饮");
      expect(result).toContain("2026-03-15");
    });

    it("不传分类时默认为其他", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("add_expense")!;

      const result = await handler(makeCtx({
        amount: 10,
        description: "杂项支出",
      }));

      expect(result).toContain("其他");
    });

    it("缺少金额返回错误", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("add_expense")!;

      const result = await handler(makeCtx({ description: "测试" }));
      expect(result).toContain("错误");
      expect(result).toContain("amount");
    });

    it("缺少描述返回错误", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("add_expense")!;

      const result = await handler(makeCtx({ amount: 10 }));
      expect(result).toContain("错误");
      expect(result).toContain("description");
    });

    it("金额为负数返回错误", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("add_expense")!;

      const result = await handler(makeCtx({ amount: -10, description: "测试" }));
      expect(result).toContain("错误");
      expect(result).toContain("大于 0");
    });

    it("日期格式无效返回错误", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("add_expense")!;

      const result = await handler(makeCtx({
        amount: 10,
        description: "测试",
        date: "2026/03/15",
      }));
      expect(result).toContain("错误");
      expect(result).toContain("YYYY-MM-DD");
    });
  });

  describe("list_expenses", () => {
    it("按月份查询支出记录", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();

      // 先添加记录
      const addHandler = handlers.get("add_expense")!;
      await addHandler(makeCtx({ amount: 25, description: "午餐", category: "餐饮", date: "2026-03-15" }));
      await addHandler(makeCtx({ amount: 15, description: "地铁", category: "交通", date: "2026-03-16" }));

      const listHandler = handlers.get("list_expenses")!;
      const result = await listHandler(makeCtx({ month: "2026-03" }));

      expect(result).toContain("2026-03");
      expect(result).toContain("午餐");
      expect(result).toContain("地铁");
      expect(result).toContain("共 2 条");
    });

    it("按 count 查询最近记录", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();

      const addHandler = handlers.get("add_expense")!;
      for (let i = 1; i <= 5; i++) {
        await addHandler(makeCtx({
          amount: i * 10,
          description: `第${i}笔`,
          date: `2026-03-0${i}`,
        }));
      }

      const listHandler = handlers.get("list_expenses")!;
      const result = await listHandler(makeCtx({ count: 2 }));
      expect(result).toContain("共 2 条");
    });

    it("无记录时提示暂无", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("list_expenses")!;
      const result = await handler(makeCtx({ month: "2026-03" }));
      expect(result).toContain("暂无记录");
    });
  });

  describe("delete_expense", () => {
    it("成功删除支出记录", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();

      // 先添加一条
      const addHandler = handlers.get("add_expense")!;
      await addHandler(makeCtx({ amount: 25, description: "午餐", date: "2026-03-15" }));

      // 获取记录 ID
      const expenses = store.listExpensesByMonth("inst-001", "user-001", "2026-03");
      const id = expenses[0].id;

      const deleteHandler = handlers.get("delete_expense")!;
      const result = await deleteHandler(makeCtx({ expense_id: id }));
      expect(result).toContain("已删除");
      expect(result).toContain(String(id));
    });

    it("删除不存在的记录返回未找到", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("delete_expense")!;
      const result = await handler(makeCtx({ expense_id: 9999 }));
      expect(result).toContain("未找到");
    });

    it("缺少 expense_id 返回错误", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("delete_expense")!;
      const result = await handler(makeCtx({}));
      expect(result).toContain("错误");
      expect(result).toContain("expense_id");
    });
  });

  describe("monthly_report", () => {
    it("返回月度总支出和分类占比", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();

      const addHandler = handlers.get("add_expense")!;
      await addHandler(makeCtx({ amount: 100, description: "聚餐", category: "餐饮", date: "2026-03-10" }));
      await addHandler(makeCtx({ amount: 200, description: "衣服", category: "购物", date: "2026-03-20" }));

      const reportHandler = handlers.get("monthly_report")!;
      const result = await reportHandler(makeCtx({ month: "2026-03" }));

      expect(result).toContain("300.00");
      expect(result).toContain("餐饮");
      expect(result).toContain("购物");
      expect(result).toContain("%");
    });

    it("无记录时提示暂无", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("monthly_report")!;
      const result = await handler(makeCtx({ month: "2026-03" }));
      expect(result).toContain("暂无支出记录");
    });
  });

  describe("category_report", () => {
    it("按分类统计", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();

      const addHandler = handlers.get("add_expense")!;
      await addHandler(makeCtx({ amount: 100, description: "聚餐", category: "餐饮", date: "2026-03-10" }));
      await addHandler(makeCtx({ amount: 50, description: "早餐", category: "餐饮", date: "2026-03-11" }));
      await addHandler(makeCtx({ amount: 200, description: "衣服", category: "购物", date: "2026-03-20" }));

      const handler = handlers.get("category_report")!;
      const result = await handler(makeCtx({ month: "2026-03" }));

      expect(result).toContain("餐饮");
      expect(result).toContain("购物");
      expect(result).toContain("350.00");
    });

    it("无记录时提示暂无", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("category_report")!;
      const result = await handler(makeCtx({ month: "2026-01" }));
      expect(result).toContain("暂无支出记录");
    });
  });

  describe("search_expenses", () => {
    it("模糊搜索支出记录", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();

      const addHandler = handlers.get("add_expense")!;
      await addHandler(makeCtx({ amount: 30, description: "麦当劳午餐", date: "2026-03-10" }));
      await addHandler(makeCtx({ amount: 25, description: "星巴克咖啡", date: "2026-03-11" }));

      const searchHandler = handlers.get("search_expenses")!;
      const result = await searchHandler(makeCtx({ keyword: "午餐" }));

      expect(result).toContain("麦当劳午餐");
      expect(result).toContain("1 条");
      expect(result).not.toContain("星巴克");
    });

    it("搜索无结果时提示", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("search_expenses")!;
      const result = await handler(makeCtx({ keyword: "不存在" }));
      expect(result).toContain("未找到");
    });

    it("缺少 keyword 返回错误", async () => {
      const tools = createExpenseTools(store);
      const handlers = tools.createHandlers();
      const handler = handlers.get("search_expenses")!;
      const result = await handler(makeCtx({}));
      expect(result).toContain("错误");
      expect(result).toContain("keyword");
    });
  });
});
