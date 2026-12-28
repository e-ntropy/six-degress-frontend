# Six Degrees 前端

Six Degrees 后端的独立 Vue 3 前端项目，使用 Vite 构建，通过 REST API 与后端交互。

- 框架：Vue 3（`<script setup>`）
- 构建工具：Vite
- 路由：Vue Router 4
- 状态管理：Pinia
- HTTP 客户端：Axios（统一响应拦截与 JWT 请求头）
- Node.js：建议 20.19+（本机已验证 v24.19.0）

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

先启动后端服务（`http://localhost:8080`），然后在本目录执行：

```powershell
npm install
npm run dev
```

开发服务器地址为 `http://localhost:5173`，`/api` 与 `/uploads`（头像等上传文件）请求由 Vite 代理到后端，无需后端配置 CORS。

后端没有默认账号，首次使用请先打开 `http://localhost:5173/register` 注册，再在 `http://localhost:5173/login` 登录。

如需让头像等文件直接指向独立文件服务器，可在环境中设置 `VITE_FILE_BASE_URL`（例如 `http://localhost:8080`）；留空时使用相对路径，由 Vite 或 Nginx 代理 `/uploads`。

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
