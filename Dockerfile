# 基于官方 WeWe RSS SQLite 镜像，注入「手动刷新限 1 次/天」的前端脚本
FROM cooderl/wewe-rss-sqlite:latest

# 1. 把限流脚本放入静态资源目录（该目录会被 NestJS 以 /dash/assets/ 前缀提供）
COPY limiter.js /app/client/assets/limiter.js

# 2. 在 HBS 模板 </body> 前引入该脚本，确保管理后台每个页面都会加载
RUN sed -i 's|</body>|<script src="/dash/assets/limiter.js"></script></body>|' /app/client/index.hbs

# 3. Render 会自动提供 RENDER_EXTERNAL_URL；若用户没手动填 SERVER_ORIGIN_URL，就用 Render 的公网地址
RUN { echo '#!/bin/sh'; echo 'export SERVER_ORIGIN_URL=${SERVER_ORIGIN_URL:-$RENDER_EXTERNAL_URL}'; echo 'exec ./docker-bootstrap.sh'; } > /app/render-start.sh && chmod +x /app/render-start.sh

WORKDIR /app
CMD ["/app/render-start.sh"]
