# @openilink/app-expense

个人记账工具，纯 SQLite 存储，零外部依赖，支持添加、查询、删除支出记录，按月统计和分类报表。

## 快速开始

```bash
npm install
npm run dev
```

### Docker 部署

```bash
docker-compose up -d
```

## 环境变量

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `HUB_URL` | 是 | — | OpeniLink Hub 服务地址 |
| `BASE_URL` | 是 | — | 本服务的公网回调地址 |
| `DB_PATH` | 否 | `data/expense.db` | SQLite 数据库文件路径 |
| `PORT` | 否 | `8095` | HTTP 服务端口 |

## 6 个 AI Tools

| 工具名 | 说明 |
|--------|------|
| `add_expense` | 添加一笔支出记录 |
| `list_expenses` | 查询支出记录（按月份或最近条数） |
| `delete_expense` | 删除一笔支出记录 |
| `monthly_report` | 月度支出报表（总支出 + 分类占比） |
| `category_report` | 按分类统计支出 |
| `search_expenses` | 模糊搜索支出记录 |

## API 路由

| 方法 | 路径 | 说明 |
|------|------|------|
| `POST` | `/hub/webhook` | 接收 Hub 推送的事件 |
| `GET` | `/oauth/setup` | 启动 OAuth 安装流程 |
| `GET` | `/oauth/redirect` | OAuth 回调处理 |
| `POST` | `/oauth/redirect` | 模式 2 直接安装 |
| `GET` | `/manifest.json` | 返回应用清单 |
| `GET` | `/health` | 健康检查 |

## License

MIT
