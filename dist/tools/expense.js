/**
 * 记账工具模块 — 添加/查询/删除/统计/搜索支出记录
 */
/** 获取当前日期（YYYY-MM-DD） */
function today() {
    return new Date().toISOString().slice(0, 10);
}
/** 获取当前月份（YYYY-MM） */
function currentMonth() {
    return new Date().toISOString().slice(0, 7);
}
/** 工具定义 */
const definitions = [
    {
        name: "add_expense",
        description: "添加一笔支出记录",
        command: "add_expense",
        parameters: {
            amount: { type: "number", description: "金额", required: true },
            description: { type: "string", description: "支出描述", required: true },
            category: { type: "string", description: "分类（默认「其他」）", required: false },
            date: { type: "string", description: "日期（YYYY-MM-DD，默认今天）", required: false },
        },
    },
    {
        name: "list_expenses",
        description: "查询支出记录，按月份或最近条数",
        command: "list_expenses",
        parameters: {
            month: { type: "string", description: "月份（格式 YYYY-MM，如 2026-03）", required: false },
            count: { type: "number", description: "查询最近 N 条记录", required: false },
        },
    },
    {
        name: "delete_expense",
        description: "删除一笔支出记录",
        command: "delete_expense",
        parameters: {
            expense_id: { type: "number", description: "支出记录 ID", required: true },
        },
    },
    {
        name: "monthly_report",
        description: "查看月度支出报表，包含总支出和分类占比",
        command: "monthly_report",
        parameters: {
            month: { type: "string", description: "月份（格式 YYYY-MM，默认当前月）", required: false },
        },
    },
    {
        name: "category_report",
        description: "按分类统计支出",
        command: "category_report",
        parameters: {
            month: { type: "string", description: "月份（格式 YYYY-MM，不传则统计全部）", required: false },
        },
    },
    {
        name: "search_expenses",
        description: "模糊搜索支出记录",
        command: "search_expenses",
        parameters: {
            keyword: { type: "string", description: "搜索关键词", required: true },
        },
    },
];
/** 创建处理函数（需要 Store 实例） */
function createHandlers(store) {
    const handlers = new Map();
    handlers.set("add_expense", async (ctx) => {
        if (!store)
            return "错误：存储服务未初始化";
        const { amount, description, category, date } = ctx.args;
        if (amount == null || amount === "")
            return "错误：请提供金额（amount）";
        if (!description)
            return "错误：请提供描述（description）";
        const numAmount = Number(amount);
        if (isNaN(numAmount) || numAmount <= 0)
            return "错误：金额必须是大于 0 的数字";
        const expenseDate = date ? String(date) : today();
        // 校验日期格式
        if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) {
            return "错误：日期格式应为 YYYY-MM-DD";
        }
        const expense = store.addExpense({
            installationId: ctx.installationId,
            userId: ctx.userId,
            amount: numAmount,
            category: category ? String(category) : "其他",
            description: String(description),
            date: expenseDate,
        });
        return `已记录支出：${expense.description}，金额 ${expense.amount.toFixed(2)} 元，分类「${expense.category}」，日期 ${expense.date}（ID: ${expense.id}）`;
    });
    handlers.set("list_expenses", async (ctx) => {
        if (!store)
            return "错误：存储服务未初始化";
        const { month, count } = ctx.args;
        let expenses;
        let title;
        if (month) {
            expenses = store.listExpensesByMonth(ctx.installationId, ctx.userId, String(month));
            title = `${month} 的支出记录`;
        }
        else if (count) {
            const n = Number(count);
            if (isNaN(n) || n <= 0)
                return "错误：count 必须是正整数";
            expenses = store.listRecentExpenses(ctx.installationId, ctx.userId, n);
            title = `最近 ${n} 条支出记录`;
        }
        else {
            // 默认查当前月
            const m = currentMonth();
            expenses = store.listExpensesByMonth(ctx.installationId, ctx.userId, m);
            title = `${m} 的支出记录`;
        }
        if (expenses.length === 0)
            return `${title}：暂无记录`;
        const lines = [`📋 ${title}（共 ${expenses.length} 条）：`];
        let total = 0;
        for (const e of expenses) {
            total += e.amount;
            lines.push(`  [${e.id}] ${e.date} | ${e.category} | ${e.amount.toFixed(2)} 元 | ${e.description}`);
        }
        lines.push(`\n💰 合计：${total.toFixed(2)} 元`);
        return lines.join("\n");
    });
    handlers.set("delete_expense", async (ctx) => {
        if (!store)
            return "错误：存储服务未初始化";
        const { expense_id } = ctx.args;
        if (expense_id == null)
            return "错误：请提供支出记录 ID（expense_id）";
        const id = Number(expense_id);
        if (isNaN(id))
            return "错误：expense_id 必须是数字";
        const deleted = store.deleteExpense(id, ctx.installationId, ctx.userId);
        if (!deleted)
            return `未找到 ID 为 ${id} 的支出记录，或无权删除`;
        return `已删除支出记录（ID: ${id}）`;
    });
    handlers.set("monthly_report", async (ctx) => {
        if (!store)
            return "错误：存储服务未初始化";
        const month = ctx.args.month ? String(ctx.args.month) : currentMonth();
        const report = store.getMonthlyReport(ctx.installationId, ctx.userId, month);
        if (report.total === 0)
            return `${month} 暂无支出记录`;
        const lines = [`📊 ${month} 月度支出报表`];
        lines.push(`💰 总支出：${report.total.toFixed(2)} 元`);
        lines.push("");
        lines.push("分类占比：");
        for (const cat of report.categories) {
            const percent = ((cat.amount / report.total) * 100).toFixed(1);
            lines.push(`  ${cat.category}：${cat.amount.toFixed(2)} 元（${percent}%，${cat.count} 笔）`);
        }
        return lines.join("\n");
    });
    handlers.set("category_report", async (ctx) => {
        if (!store)
            return "错误：存储服务未初始化";
        const month = ctx.args.month ? String(ctx.args.month) : undefined;
        const categories = store.getCategoryReport(ctx.installationId, ctx.userId, month);
        if (categories.length === 0) {
            return month ? `${month} 暂无支出记录` : "暂无支出记录";
        }
        const title = month ? `${month} 分类统计` : "全部分类统计";
        const total = categories.reduce((sum, c) => sum + c.amount, 0);
        const lines = [`📊 ${title}`];
        for (const cat of categories) {
            const percent = ((cat.amount / total) * 100).toFixed(1);
            lines.push(`  ${cat.category}：${cat.amount.toFixed(2)} 元（${percent}%，${cat.count} 笔）`);
        }
        lines.push(`\n💰 合计：${total.toFixed(2)} 元`);
        return lines.join("\n");
    });
    handlers.set("search_expenses", async (ctx) => {
        if (!store)
            return "错误：存储服务未初始化";
        const { keyword } = ctx.args;
        if (!keyword)
            return "错误：请提供搜索关键词（keyword）";
        const expenses = store.searchExpenses(ctx.installationId, ctx.userId, String(keyword));
        if (expenses.length === 0)
            return `未找到包含「${keyword}」的支出记录`;
        const lines = [`🔍 搜索「${keyword}」找到 ${expenses.length} 条记录：`];
        let total = 0;
        for (const e of expenses) {
            total += e.amount;
            lines.push(`  [${e.id}] ${e.date} | ${e.category} | ${e.amount.toFixed(2)} 元 | ${e.description}`);
        }
        lines.push(`\n💰 合计：${total.toFixed(2)} 元`);
        return lines.join("\n");
    });
    return handlers;
}
/** 创建记账工具模块（传入 Store 实例） */
export function createExpenseTools(store) {
    return {
        definitions,
        createHandlers: () => createHandlers(store),
    };
}
/** 导出定义供外部使用 */
export const expenseDefinitions = definitions;
//# sourceMappingURL=expense.js.map