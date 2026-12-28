# Six Degrees 前端

Six Degrees 后端的独立 Vue 3 前端项目，使用 Vite 构建，通过 REST API 与后端交互。

- 框架：Vue 3（`<script setup>`）
- 构建工具：Vite
- 路由：Vue Router 4
- 状态管理：Pinia
- HTTP 客户端：Axios（统一响应拦截与 JWT 请求头）
- 开发环境使用 Node.js 24，版本文件为 `.nvmrc`

## 协作开发

两个仓库均使用 `dev/entropy`。首次运行可直接按[后端快速开始](https://github.com/e-ntropy/SixDegress/tree/dev/entropy#协作开发快速开始)克隆两个仓库并启动 MySQL 和后端。已启动后端的同事只需在当前目录执行下方开发命令。

## 功能

- 文件中心（`/files`）支持上传、可见文件搜索、我的文件、编辑、删除、在线播放和下载。默认仅自己可见、价格为零。单文件最大 200 MB，传输进度与后台上传状态分别显示。
- 可按名称、描述、所有者 ID、价格和权限筛选，自己的文件可进一步按上传状态筛选。仅所有者可删除，只有已完成的文件可编辑。可见付费视频可播放，付费下载由后端检查所有权或购买权限。本期没有购买操作。
- `src/api/files.js` 封装元数据与上传接口，`src/api/fileMedia.js` 通过登录态申请短期链接。`FilePlayer.vue` 使用原生控件，续期时保留进度。下载走浏览器原生附件机制，无需在内存聚合整个文件。运行 `node --test` 执行账号与文件工具测试。

- 注册：`userId` + `password`，前端校验两次密码一致及字段规则
- 登录：`userId` + `password`，JWT 保存在 `localStorage` 的 `six-degrees-token-v2`
- 个人中心（`/profile`）：
  - 进入页面时调用 `GET /api/user-info/getUserInfo?userId={auth.user.id}` 加载当前用户资料，并在加载中显示 loading、失败时显示错误与「重试」
  - 展示头像、用户名、性别、签名、登录账号、资料 ID、关联用户 ID、资产、创建/更新时间
  - 「编辑资料」弹窗：`userName`、`userGender`（0 男性 / 1 女性 / 2 神秘性别）、`userSignature`，字段错误按 `error.data` 映射，提交时始终携带当前签名
  - 「更换头像」：点击头像或按钮选择图片，仅支持 JPEG、PNG、GIF、WEBP，单文件不超过 5MB；上传失败保留已选文件可重试
  - 「修改密码」弹窗：新密码 + 确认新密码（无需旧密码），成功后清除登录状态并跳转登录页
  - 「退出登录」清除 Token、用户信息与资料状态
- 刷新页面后先通过 `GET /api/auth/me` 恢复登录状态，再由个人中心拉取资料回显
- 统一错误处理：400 字段校验错误映射到表单；401 清除 Token 并跳转登录页；403 提示「只能操作本人数据」；409 提示用户 ID 已存在；网络错误提示无法连接服务器

旧版 Token 存储在 `six-degrees-token` 下，前端启动时会自动清除。

## 开发

在前端仓库根目录执行以下命令。Windows PowerShell 如限制脚本执行可使用 `npm.cmd`。

```sh
npm ci
npm run dev
```

打开 [注册页面](http://127.0.0.1:5173/register) 创建本地账号。开发服务器会将 `/api` 和 `/uploads` 代理到 `http://127.0.0.1:8080`。默认端口可直接使用。

调整端口时复制 `.env.example` 为 `.env.local` 并重启 Vite。若后端 `SERVER_PORT=18080`，设置 `DEV_PROXY_TARGET=http://127.0.0.1:18080`，末尾不加 `/api`。通过 `DEV_PORT` 设置本地前端端口。保留 `VITE_API_BASE_URL=/api` 可让播放器、下载和应用接口使用同一代理。独立头像服务可设置 `VITE_FILE_BASE_URL`。

`VITE_*` 变量会暴露给浏览器。数据库密码和签名密钥只放在后端。每位开发者保留自己的 `.env.local`，协作时只更新模板。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行 Node 单元测试 |
| `npm run build` | 生成生产构建 |
| `npm run smoke` | 另开终端，通过本地 Vite 验证注册、登录、资料、上传、检索、分段下载和删除 |

联调检查会创建随机账号、个人资料和私有测试文件，结束时删除文件并保留账号、资料和删除快照。仅在个人开发库运行。数据库初始化、升级和排错见[团队开发指南](https://github.com/e-ntropy/SixDegress/blob/dev/entropy/docs/development.md)。

## 路由

| 路径 | 页面 | 说明 |
| --- | --- | --- |
| `/login` | 登录 | 公开页面，已登录访问会跳转 `/profile` |
| `/register` | 注册 | 公开页面，已登录访问会跳转 `/profile` |
| `/files` | 文件中心 | 需登录，可在个人中心进入 |
| `/profile` | 个人中心 | 需要登录，未登录访问会跳转 `/login` |
| `/` | 重定向 | 重定向到 `/profile` |

## 构建

```powershell
npm run build
```

产物输出到 `dist/`。生产部署建议由 Nginx 托管 `dist/` 并将 `/api`、`/uploads` 反向代理到后端：

```nginx
location / {
    try_files $uri $uri/ /index.html;
}

location ~ ^/api/file/(play|download)/ {
    access_log off;
    proxy_buffering off;
    proxy_cache off;
    proxy_set_header Range $http_range;
    proxy_pass http://127.0.0.1:8080;
}

location /api/ {
    client_max_body_size 220m;
    proxy_read_timeout 300s;
    proxy_send_timeout 300s;
    proxy_pass http://127.0.0.1:8080;
}

location /uploads/ {
    proxy_pass http://127.0.0.1:8080;
}
```

播放器和下载链接沿用 VITE_API_BASE_URL。生产代理需转发 Range，避免记录带票据的 URL。仅头像使用 `/uploads` 公共目录。请保留 DELETE 请求的 JSON 请求体，不要将后端私有文件目录映射为静态资源。

## 目录结构

```text
src/
├─ api/          # Axios 实例、认证接口与 user-info 接口封装
├─ components/   # 编辑资料、修改密码弹窗
├─ router/       # 路由与登录守卫
├─ stores/       # Pinia 登录状态与用户资料
├─ types/        # 性别常量与数据类型说明（JSDoc）
├─ utils/        # 错误提示、头像地址解析与图片校验
├─ views/        # 页面组件（登录、注册、个人中心）
├─ App.vue
├─ main.js
└─ style.css
```

接口约定见后端仓库的 `docs/api.md`，本次改造说明见 `docs/frontend-refactor-plan.md`。
