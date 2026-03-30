/**
 * 工具注册中心 — 汇总所有记账工具模块
 */

import type { ToolDefinition, ToolHandler } from "../hub/types.js";
import type { Store } from "../store.js";
import { createExpenseTools } from "./expense.js";

/**
 * 收集所有工具定义和处理函数
 * @param store Store 实例，传给需要数据库的工具模块
 * @returns 工具定义列表和处理函数映射
 */
export function collectAllTools(store: Store): {
  definitions: ToolDefinition[];
  handlers: Map<string, ToolHandler>;
} {
  const allModules = [createExpenseTools(store)];

  const definitions: ToolDefinition[] = [];
  const handlers = new Map<string, ToolHandler>();

  for (const mod of allModules) {
    definitions.push(...mod.definitions);
    const moduleHandlers = mod.createHandlers();
    for (const [name, handler] of moduleHandlers) {
      handlers.set(name, handler);
    }
  }

  return { definitions, handlers };
}
