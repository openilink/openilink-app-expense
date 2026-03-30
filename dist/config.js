/**
 * 应用配置接口与加载逻辑
 */
/** 从环境变量加载配置 */
export function loadConfig(env = process.env) {
    const config = {
        port: env.PORT?.trim() || "8095",
        hubUrl: env.HUB_URL?.trim() || "",
        baseUrl: env.BASE_URL?.trim() || "",
        dbPath: env.DB_PATH?.trim() || "data/expense.db",
    };
    // 校验必填项
    const required = ["hubUrl", "baseUrl"];
    for (const key of required) {
        if (!config[key]) {
            throw new Error(`缺少必填配置: ${key}（对应环境变量: ${toEnvName(key)}）`);
        }
    }
    return config;
}
/** 将 camelCase 转为 UPPER_SNAKE_CASE */
function toEnvName(key) {
    return key.replace(/([A-Z])/g, "_$1").toUpperCase();
}
//# sourceMappingURL=config.js.map