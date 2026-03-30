/**
 * 命令路由器 —— 将 Hub 事件分发到对应的工具处理函数
 */
import type { HubEvent, ToolDefinition, ToolHandler } from "./hub/types.js";
import type { HubClient } from "./hub/client.js";
import type { Store } from "./store.js";
/** Router 构造参数 */
export interface RouterOptions {
    /** 工具定义列表 */
    definitions: ToolDefinition[];
    /** 工具处理函数映射（name → handler） */
    handlers: Map<string, ToolHandler>;
    /** Store 实例 */
    store: Store;
}
/**
 * 命令路由器
 *
 * 负责：
 * 1. 接收 Hub 推送的 command 类型事件
 * 2. 解析 command 名称，匹配对应的 ToolHandler
 * 3. 构建 ToolContext 并执行 handler
 */
export declare class Router {
    private definitions;
    private handlers;
    private store;
    constructor(opts: RouterOptions);
    /** 获取所有已注册的工具定义 */
    getDefinitions(): ToolDefinition[];
    /** 处理 Hub 推送的 command 事件 */
    handleCommand(event: HubEvent): Promise<string | undefined>;
    /** 完整处理流程：执行命令并通过 HubClient 异步推送结果 */
    handleAndReply(event: HubEvent, hubClient: HubClient): Promise<void>;
}
//# sourceMappingURL=router.d.ts.map