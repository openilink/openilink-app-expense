/**
 * Hub Bot API 客户端
 *
 * 封装与 Hub 的 HTTP 通信，提供发送消息、同步工具定义等能力。
 * Bot API: POST {hubUrl}/bot/v1/message/send
 */
/**
 * Hub Bot API 客户端
 * 通过 appToken 认证，向 Hub 发送消息和同步工具
 */
export class HubClient {
    hubUrl;
    appToken;
    constructor(hubUrl, appToken) {
        // 移除末尾斜杠
        this.hubUrl = hubUrl.replace(/\/+$/, "");
        this.appToken = appToken;
    }
    /**
     * 发送文本消息
     * @param to 目标用户/群组 ID
     * @param text 文本内容
     * @param traceId 可选的追踪 ID
     */
    async sendText(to, text, traceId) {
        await this.sendMessage({ to, type: "text", content: text, trace_id: traceId });
    }
    /**
     * 发送消息（支持媒体类型）
     * POST {hubUrl}/bot/v1/message/send
     * body: {to, type, content, url?, base64?, filename?, trace_id?}
     */
    async sendMessage(params) {
        const url = `${this.hubUrl}/bot/v1/message/send`;
        const payload = {
            to: params.to,
            type: params.type,
            content: params.content,
        };
        if (params.url)
            payload.url = params.url;
        if (params.base64)
            payload.base64 = params.base64;
        if (params.filename)
            payload.filename = params.filename;
        if (params.trace_id)
            payload.trace_id = params.trace_id;
        const resp = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${this.appToken}`,
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(30_000),
        });
        if (!resp.ok) {
            const errText = await resp.text();
            throw new Error(`[hub-client] 发送消息失败: ${resp.status} ${resp.statusText} - ${errText}`);
        }
    }
    /**
     * 同步工具定义到 Hub（PUT /bot/v1/app/tools）
     */
    async syncTools(tools) {
        const url = `${this.hubUrl}/bot/v1/app/tools`;
        const resp = await fetch(url, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${this.appToken}`,
            },
            body: JSON.stringify({ tools }),
            signal: AbortSignal.timeout(10_000),
        });
        if (!resp.ok) {
            const errText = await resp.text();
            console.error(`[hub-client] syncTools 失败 [${resp.status}]: ${errText}`);
        }
    }
}
//# sourceMappingURL=client.js.map