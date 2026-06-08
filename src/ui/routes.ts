import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import Database from "better-sqlite3";

export function createUiRoutes(db: Database.Database): Hono {
  const app = new Hono();

  app.use("/ui/app.css", serveStatic({ root: "src/ui/public" }));
  app.use("/ui/app.js", serveStatic({ root: "src/ui/public" }));

  app.get("/ui", (c) => c.redirect("/ui/panels"));

  app.get("/ui/panels", (c) => {
    return c.html(`<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>悟空 · wukong</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.min.css" />
  <link rel="stylesheet" href="/ui/app.css" />
  <script src="https://unpkg.com/htmx.org@2.0.4"></script>
  <script src="https://unpkg.com/htmx.org@2.0.4/dist/ext/sse.js"></script>
</head>
<body hx-ext="sse" sse-connect="/ui/events">
  <header>
    <nav>
      <ul><li><h2>🐵 悟空</h2></li></ul>
      <ul>
        <li><small>本地 Agent 记忆系统</small></li>
      </ul>
    </nav>
  </header>
  <div class="dashboard">
    <aside class="sidebar">
      <section id="panel-sessions" hx-get="/ui/sessions" hx-trigger="load, every 30s" hx-swap="innerHTML">
        <div class="loading">加载中...</div>
      </section>
      <section id="panel-messages" hx-get="/ui/messages" hx-trigger="load, every 30s" hx-swap="innerHTML">
        <div class="loading">加载中...</div>
      </section>
    </aside>
    <main class="content">
      <section id="panel-knowledge" hx-get="/ui/knowledge" hx-trigger="load" hx-swap="innerHTML">
        <div class="loading">加载中...</div>
      </section>
    </main>
  </div>
  <script src="/ui/app.js"></script>
</body>
</html>`);
  });

  // 会话面板
  app.get("/ui/sessions", (c) => {
    const sessions = db.prepare(
      "SELECT * FROM sessions ORDER BY updated_at DESC LIMIT 20",
    ).all() as Array<Record<string, unknown>>;
    const rows = sessions
      .map(
        (s) =>
          `<div class="card session-item ${s.status}">
            <div class="card-header">
              <span class="status-dot ${s.status === "active" ? "active" : ""}"></span>
              <strong>${s.agent || "未知"}</strong>
            </div>
            <small>${s.id}</small>
          </div>`,
      )
      .join("");
    return c.html(`<div class="panel">
      <h4>📋 会话列表</h4>
      <div class="card-list">${rows || '<p class="empty">暂无会话</p>'}</div>
    </div>`);
  });

  // 知识库面板
  app.get("/ui/knowledge", (c) => {
    const q = c.req.query("q") ?? "";
    const format = c.req.query("format") ?? "";
    let sql = "SELECT * FROM knowledge_index WHERE enable = 1";
    const params: unknown[] = [];
    if (q) {
      sql =
        "SELECT ki.* FROM knowledge_index ki JOIN knowledge_fts kf ON ki.id = kf.rowid WHERE ki.enable = 1 AND knowledge_fts MATCH ?";
      params.push(q);
    }
    if (format) {
      sql += " AND format = ?";
      params.push(format);
    }
    sql += " ORDER BY saved_at DESC LIMIT 50";
    const entries = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    const rows = entries
      .map(
        (e) => `
          <div class="card knowledge-card">
            <div class="card-header">
              <strong>${e.name}</strong>
              <span class="badge badge-${e.format}">${e.format}</span>
            </div>
            <div class="meta">
              <span>📅 ${e.saved_at || "—"}</span>
              <span>${e.remote ? "☁️ 已同步" : "📋 待同步"}</span>
            </div>
            ${e.description ? `<p class="desc">${e.description}</p>` : ""}
          </div>`,
      )
      .join("");
    const kbTotal = (db.prepare("SELECT COUNT(*) as c FROM knowledge_index WHERE enable = 1").get() as { c: number }).c;
    const synced = (db.prepare("SELECT COUNT(*) as c FROM knowledge_index WHERE enable = 1 AND remote = 1").get() as { c: number }).c;
    return c.html(`<div class="panel">
      <div class="panel-header">
        <h4>📚 知识库</h4>
        <div class="stats">
          <span>共 ${kbTotal} 条</span>
          <span class="sep">|</span>
          <span>已同步 ${synced} 条</span>
        </div>
      </div>
      <form class="search-bar" hx-get="/ui/knowledge" hx-target="#panel-knowledge" hx-swap="innerHTML">
        <input type="search" name="q" placeholder="输入关键词搜索知识..." value="${q.replace(/"/g, "&quot;")}" />
        <select name="format">
          <option value="">全部格式</option>
          <option value="md" ${format === "md" ? "selected" : ""}>Markdown</option>
          <option value="doc" ${format === "doc" ? "selected" : ""}>文档</option>
          <option value="picture" ${format === "picture" ? "selected" : ""}>图片</option>
          <option value="other" ${format === "other" ? "selected" : ""}>其他</option>
        </select>
        <button type="submit">搜索</button>
      </form>
      <div class="card-list">${rows || '<p class="empty">暂无知识条目</p>'}</div>
    </div>`);
  });

  // 消息面板
  app.get("/ui/messages", (c) => {
    const messages = db
      .prepare("SELECT * FROM messages ORDER BY created_at DESC LIMIT 50")
      .all() as Array<Record<string, unknown>>;
    const rows = messages
      .map(
        (m) =>
          `<div class="card message-item ${m.is_read ? "" : "unread"}">
            <div class="card-header">
              <strong>${m.from_agent || "系统"}</strong>
              <small>${m.created_at}</small>
            </div>
            <p>${m.content}</p>
          </div>`,
      )
      .join("");
    return c.html(`<div class="panel">
      <h4>💬 消息中心</h4>
      <div class="card-list">${rows || '<p class="empty">暂无消息</p>'}</div>
    </div>`);
  });

  // SSE 实时推送
  app.get("/ui/events", (c) => {
    return c.body(
      new ReadableStream({
        start(controller) {
          const pushStats = () => {
            const stats = db
              .prepare("SELECT COUNT(*) as count FROM knowledge_index WHERE enable = 1")
              .get() as { count: number };
            controller.enqueue(`event: stats\ndata: ${stats.count}\n\n`);
          };
          pushStats();
          const interval = setInterval(pushStats, 10000);
          c.req.raw.signal.addEventListener("abort", () => clearInterval(interval));
        },
      }),
      200,
      {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    );
  });

  return app;
}
