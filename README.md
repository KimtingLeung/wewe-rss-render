# WeWe RSS on Render 部署指南

> 本方案用于替代阅灵，作为「朗读博客」V2.0 的公众号文章源。
> 部署完成后，你会得到一个 WeWe RSS 管理后台地址，扫码登录微信读书、添加 6 个公众号后，把 RSS 链接发给我，我再完成播放列表网页的自动更新。

## 一、需要准备什么

1. 一个 **GitHub 账号**（用于存放部署配置文件）。
2. 一个 **Render 账号**（可用 GitHub 直接登录，免费层无需信用卡）。
3. 约 10 分钟时间。

## 二、创建 GitHub 仓库

1. 打开 https://github.com/new
2. 仓库名填 `wewe-rss-render`（可自定义）。
3. 选择 **Public**（公开仓库 Render 才能直接读取）。
4. 不要勾选 README、.gitignore、license，直接点 **Create repository**。
5. 进入新仓库后，点击 **uploading an existing file**。
6. 把本文件夹里的 3 个文件拖到上传区：
   - `Dockerfile`
   - `limiter.js`
   - `render.yaml`
7. 点击 **Commit changes**。

## 三、在 Render 创建服务

1. 打开 https://dashboard.render.com/
2. 用 GitHub 登录。
3. 点击顶部 **New +** → **Web Service**。
4. 选择 **Build and deploy from a Git repository**。
5. 找到并选择你刚创建的 `wewe-rss-render` 仓库，点击 **Connect**。
6. Render 会自动识别 `render.yaml`，填写如下：
   - **Name**：`wewe-rss`（可自定义，会成为访问域名的一部分）。
   - **Region**：建议选 **Singapore** 或 **Oregon**（离国内近一点）。
   - **Branch**：`main`。
   - **Runtime**：Docker。
   - **Plan**：Free。
7. 向下滚动到 **Environment Variables**，确认已自动带入：
   - `DATABASE_TYPE` = `sqlite`
   - `CRON_EXPRESSION` = `5 6 * * *`
   - `UPDATE_DELAY_TIME` = `60`
   - `MAX_REQUEST_PER_MINUTE` = `20`
   - `PLATFORM_URL` = `https://weread.965111.xyz`
   - `FEED_MODE` = `fulltext`（确保 RSS 输出完整正文，方便后续朗读）
   - `TZ` = `Asia/Shanghai`
8. **手动添加关键环境变量**：
   - `AUTH_CODE` = `q4G_N7KfoOJEBfeilv6-c67S`（这是管理后台登录密码，请完整复制，不要加引号）。
9. 向下滚动到 **Disks**：
   - 如果 Render 没有自动创建，点击 **Add Disk**。
   - **Name**：`wewe-rss-data`
   - **Mount Path**：`/app/data`
   - **Size**：`1 GB`
10. 点击页面底部 **Create Web Service**。

## 四、等待部署完成

- 首次构建约需 2–5 分钟（Render 免费层在海外构建）。
- 部署成功后，页面会显示一个类似 `https://wewe-rss-xxx.onrender.com` 的 URL。
- 把这个 URL 复制保存好，这就是管理后台地址。

## 五、登录管理后台

1. 打开部署成功的 URL。
2. 系统会要求输入 **AUTH_CODE**。
3. 填入：`q4G_N7KfoOJEBfeilv6-c67S`
4. 进入后台。

## 六、添加微信读书账号（关键步骤）

1. 在后台左侧点击 **账号管理**。
2. 点击 **添加读书账号**。
3. 用微信扫码登录微信读书。
4. **重要**：不要勾选「24 小时后自动退出」，否则每天需要重新扫码。
5. 登录成功后，账号会出现在列表中。

## 七、添加 6 个公众号订阅

1. 在后台左侧点击 **订阅源**。
2. 点击 **添加**。
3. 会弹出一个输入框，要求粘贴公众号文章链接。
4. 按用户给的 6 个公众号，每个号复制一篇文章链接，依次添加：
   - 亨特研究笔记
   - 梅森投研
   - 猫笔刀
   - 价值投资局座
   - 老樊研究院
   - 格兰投研
5. 添加方法：
   - 在微信里打开该公众号的任意一篇文章。
   - 点击右上角「···」→「复制链接」。
   - 粘贴到 WeWe RSS 的输入框，点击确定。
6. 添加完全部 6 个后，左侧列表会显示所有订阅源。

## 八、获取 6 个 RSS 链接并返回

添加完成后，每个订阅源右侧会出现一个 **RSS** 按钮。点击每个订阅源的 **RSS** 按钮，会打开类似：

```
https://你的域名/feeds/MP_WXS_xxxxxx.atom
```

请把 6 个这样的链接全部复制下来，发给我。我收到后会：

1. 把这 6 个链接写入 CloudBase 云函数的 `RSS_FEEDS` 环境变量。
2. 把定时任务从 06:00 改为 **06:30**（等 WeWe RSS 06:05 自动抓取完成后）。
3. 重新部署播放列表网页，给你最终访问 URL。

## 九、关于刷新限制的重要提醒

- **自动任务**：每天 06:05（北京时间）会自动抓取一次，无需手动操作。
- **手动刷新**：管理后台的「更新全部」按钮已被限制为 **每天只能点 1 次**。
  - 今天点过后，按钮会变灰，第二天自动恢复。
  - 这是为了保护微信读书账号不被关进小黑屋。
- **除了「更新全部」按钮外，不要在后台做任何额外刷新操作**。
- 如果某天发现没有新文章，优先等第二天 06:05 自动抓取，不要频繁手动刷新。

## 十、如果部署遇到问题

- 构建失败：检查 GitHub 仓库里 3 个文件是否齐全（Dockerfile、limiter.js、render.yaml）。
- 服务启动后 502：Render 免费层首次冷启动较慢，等待 30 秒再刷新。
- 数据丢失：确认 Disk 挂载路径是 `/app/data`，大小 1GB。
- 域名打不开：Render 免费服务 15 分钟无访问会休眠，首次访问需要 30 秒左右唤醒。
