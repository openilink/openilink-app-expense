/**
 * 记账工具模块 — 添加/查询/删除/统计/搜索支出记录
 */
import type { ToolModule, ToolDefinition } from "../hub/types.js";
import type { Store } from "../store.js";
/** 创建记账工具模块（传入 Store 实例） */
export declare function createExpenseTools(store: Store): ToolModule;
/** 导出定义供外部使用 */
export declare const expenseDefinitions: ToolDefinition[];
//# sourceMappingURL=expense.d.ts.map