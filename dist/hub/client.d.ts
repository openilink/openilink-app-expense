/**
 * Hub Bot API 客户端
 *
 * 封装与 Hub 的 HTTP 通信，提供发送消息、同步工具定义等能力。
 * Bot API: POST {hubUrl}/bot/v1/message/send
 */
import type { ToolDefinition } from "./types.js";
/** 发送消息请求参数 */
export interface SendMessageParams {
    /** 目标用户/群组 ID */
    to: string;
    /** 消息类型（text / image / file 等） */
    type: string;
    /** 消息内容 */
    content: string;
    /** 媒体 URL（可选） */
    url?: string;
    /** 媒体 base64 数据（可选） */
    base64?: string;
    /** 文件名（可选） */
    filename?: string;
    /** 链路追踪 ID（可选） */
    trace_id?: string;
}
/**
 * Hub Bot API 客户端
 * 通过 appToken 认证，向 Hub 发送消息和同步工具
 */
export declare class HubClient {
    private hubUrl;
    private appToken;
    constructor(hubUrl: string, appToken: string);
    /**
     * 发送文本消息
     * @param to 目标用户/群组 ID
     * @param text 文本内容
     * @param traceId 可选的追踪 ID
     */
    sendText(to: string, text: string, traceId?: string): Promise<void>;
    /**
     * 发送消息（支持媒体类型）
     * POST {hubUrl}/bot/v1/message/send
     * body: {to, type, content, url?, base64?, filename?, trace_id?}
     */
    sendMessage(params: SendMessageParams): Promise<void>;
    /**
     * 同步工具定义到 Hub（PUT /bot/v1/app/tools）
     */
    syncTools(tools: ToolDefinition[]): Promise<void>;
}
//# sourceMappingURL=client.d.ts.map