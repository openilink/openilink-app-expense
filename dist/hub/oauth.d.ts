/**
 * OAuth PKCE 授权流程处理
 *
 * 流程：
 * 1. 用户访问 /oauth/setup?hub=...&app_id=...&bot_id=...&state=...&return_url=...
 *    → 生成 PKCE 码对，重定向到 Hub 授权页 /api/apps/{appId}/oauth/authorize
 * 2. Hub 回调 /oauth/redirect?code=xxx&state=xxx
 *    → 用 code + code_verifier 向 /api/apps/{appId}/oauth/exchange 换取凭证
 * 3. 将安装信息持久化到 Store
 * 4. 安装成功后同步工具定义到 Hub
 * 5. 回调完成后重定向到 returnUrl
 */
import type { Store } from "../store.js";
import type { Config } from "../config.js";
import type { ToolDefinition } from "./types.js";
import type { IncomingMessage, ServerResponse } from "node:http";
/** OAuth 处理器配置 */
export interface OAuthOptions {
    config: Config;
    store: Store;
    /** 工具定义列表，OAuth 成功后同步到 Hub */
    tools?: ToolDefinition[];
}
/**
 * 处理 OAuth 安装流程第一步：生成 PKCE 并重定向到 Hub 授权页
 * 路由: GET /oauth/setup?hub=...&app_id=...&bot_id=...&state=...&return_url=...
 */
export declare function handleOAuthStart(req: IncomingMessage, res: ServerResponse, opts: OAuthOptions): void;
/**
 * 处理 OAuth 安装流程第二步：用授权码 + code_verifier 换取凭证并保存
 * 路由: GET /oauth/redirect?code=xxx&state=xxx
 * 交换接口: POST /api/apps/{appId}/oauth/exchange  body: {code, code_verifier}
 * 成功后重定向到 returnUrl
 */
export declare function handleOAuthCallback(req: IncomingMessage, res: ServerResponse, opts: OAuthOptions): Promise<void>;
//# sourceMappingURL=oauth.d.ts.map