/**
 * Webhook 事件接收与分发
 *
 * 负责：
 * 1. 接收 Hub 推送的 HTTP POST 请求
 * 2. url_verification 在签名验证之前处理
 * 3. 验证 HMAC-SHA256 签名（X-Timestamp + X-Signature）
 * 4. 将业务事件分发给注册的回调函数
 * 5. command 事件支持同步/异步超时响应（Promise.race 2500ms）
 * 6. 异步推送: to = data.group?.id ?? data.sender?.id
 */
import type { Store } from "../store.js";
import type { HubEvent, Installation } from "./types.js";
import type { HubClient } from "./client.js";
import type { IncomingMessage, ServerResponse } from "node:http";
/** command 事件处理回调（返回结果文本） */
export type CommandHandler = (event: HubEvent, installation: Installation) => Promise<string | null>;
/** 获取 HubClient 实例的工厂函数 */
export type HubClientFactory = (installation: Installation) => HubClient;
/** Webhook 处理器配置 */
export interface WebhookOptions {
    store: Store;
    /** command 事件回调，返回工具执行结果 */
    onCommand: CommandHandler;
    /** 获取 HubClient 工厂，用于超时后异步回复 */
    getHubClient: HubClientFactory;
}
/**
 * 处理 Hub Webhook 请求
 *
 * 1. 读取并解析 body
 * 2. url_verification 类型直接返回 challenge（在签名验证之前）
 * 3. 查找对应 installation，验证签名（X-Timestamp + X-Signature）
 * 4. command 事件使用 Promise.race 2500ms 做同步/异步超时控制
 * 5. 异步推送使用 sendText，to = data.group?.id ?? data.sender?.id
 */
export declare function handleWebhook(req: IncomingMessage, res: ServerResponse, opts: WebhookOptions): Promise<void>;
//# sourceMappingURL=webhook.d.ts.map