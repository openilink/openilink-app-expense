/**
 * 应用配置接口与加载逻辑
 */
/** 全局配置项 */
export interface Config {
    /** HTTP 服务端口，默认 "8095" */
    port: string;
    /** Hub 服务地址，必填 */
    hubUrl: string;
    /** 本 App 的公网回调地址，必填 */
    baseUrl: string;
    /** SQLite 数据库文件路径，默认 "data/expense.db" */
    dbPath: string;
}
/** 从环境变量加载配置 */
export declare function loadConfig(env?: Record<string, string | undefined>): Config;
//# sourceMappingURL=config.d.ts.map