/**
 * 工具注册中心 — 汇总所有记账工具模块
 */
import type { ToolDefinition, ToolHandler } from "../hub/types.js";
import type { Store } from "../store.js";
/**
 * 收集所有工具定义和处理函数
 * @param store Store 实例，传给需要数据库的工具模块
 * @returns 工具定义列表和处理函数映射
 */
export declare function collectAllTools(store: Store): {
    definitions: ToolDefinition[];
    handlers: Map<string, ToolHandler>;
};
//# sourceMappingURL=index.d.ts.map