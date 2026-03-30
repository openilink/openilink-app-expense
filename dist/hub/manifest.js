/**
 * 应用清单定义
 *
 * 向 Hub 注册时使用的元信息，包含应用名称、图标、订阅的事件类型等。
 */
/** 记账应用清单 */
export const manifest = {
    slug: "expense",
    name: "记账助手",
    icon: "💰",
    description: "个人记账工具，支持添加、查询、删除支出记录，按月统计和分类报表",
    events: ["command"],
    config_schema: {},
    guide: "无需配置，安装后即可使用。",
};
//# sourceMappingURL=manifest.js.map