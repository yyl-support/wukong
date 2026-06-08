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
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>wukong</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.min.css" />
  <link rel="stylesheet" href="/ui/app.css" />
  <script src="https://unpkg.com/htmx.org@2.0.4"></script>
  <script src="https://unpkg.com/htmx.org@2.0.4/dist/ext/sse.js"></script>
</head>
<body hx-ext="sse" sse-connect="/ui/events">
  <header class="container-fluid">
    <nav>
      <ul><li><strong>wukong</strong></li></ul>
    </nav>
  </header>
  <main class="container-fluid">
    <div class="grid">
      <div id="panel-sessions" hx-get="/ui/sessions" hx-trigger="load" hx-swap="innerHTML">Loading...</div>
      <div id="panel-knowledge" hx-get="/ui/knowledge" hx-trigger="load" hx-swap="innerHTML" style="grid-column: span 2">Loading...</div>
      <div id="panel-messages" hx-get="/ui/messages" hx-trigger="load" hx-swap="innerHTML">Loading...</div>
    </div>
  </main>
  <footer class="container-fluid"><small>wk v0.1.0</small></footer>
  <script src="/ui/app.js"></script>
</body>
</html>`);
  });

  // Sessions panel
  app.get("/ui/sessions", (c) => {
    const sessions = db.prepare("SELECT * FROM sessions ORDER BY updated_at DESC LIMIT 20").all();
    const rows = (sessions as Array<Record<string, unknown>>)
      .map(
        (s) =>
          `<div class="session-item ${s.status}">
            <strong>${s.status === "active" ? "●" : "○"} ${s.agent}</strong>
            <br /><small>${(s.id as string).slice(0, 8)}</small>
          </div>`,
      )
      .join("");
    return c.html(`<div>
      <h4>Sessions</h4>
      ${rows || "<p>No sessions yet</p>"}
    </div>`);
  });

  // Knowledge panel
  app.get("/ui/knowledge", (c) => {
    const q = c.req.query("q") ?? "";
    const format = c.req.query("format") ?? "";
    let sql = "SELECT * FROM knowledge_index WHERE enable = 1";
    const params: unknown[] = [];
    if (q) {
      sql = `SELECT ki.* FROM knowledge_index ki JOIN knowledge_fts kf ON ki.id = kf.rowid WHERE ki.enable = 1 AND knowledge_fts MATCH ?`;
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
        (e) =>
          `<div class="knowledge-card">
            <strong>${e.name}</strong>
            <div class="meta">${e.saved_at} | ${e.format} | ${e.remote ? "&#9729; synced" : "&#9729; pending"}</div>
            ${e.description ? `<p>${e.description}</p>` : ""}
          </div>`,
      )
      .join("");
    return c.html(`<div>
      <h4>Knowledge</h4>
      <form hx-get="/ui/knowledge" hx-target="#panel-knowledge" hx-swap="innerHTML">
        <input type="search" name="q" placeholder="Search..." value="${q}" />
        <select name="format">
          <option value="">All</option>
          <option value="md" ${format === "md" ? "selected" : ""}>md</option>
          <option value="doc" ${format === "doc" ? "selected" : ""}>doc</option>
          <option value="picture" ${format === "picture" ? "selected" : ""}>picture</option>
          <option value="other" ${format === "other" ? "selected" : ""}>other</option>
        </select>
        <button type="submit">Search</button>
      </form>
      <hr />
      ${rows || "<p>No knowledge entries</p>"}
    </div>`);
  });

  // Messages panel
  app.get("/ui/messages", (c) => {
    const messages = db
      .prepare("SELECT * FROM messages ORDER BY created_at DESC LIMIT 50")
      .all() as Array<Record<string, unknown>>;
    const rows = messages
      .map(
        (m) =>
          `<div class="message-item ${m.is_read ? "" : "unread"}">
            <strong>${m.from_agent}</strong> <small>${m.created_at}</small>
            <p>${m.content}</p>
          </div>`,
      )
      .join("");
    return c.html(`<div>
      <h4>Messages</h4>
      ${rows || "<p>No messages yet</p>"}
    </div>`);
  });

  // SSE endpoint for real-time stats
  app.get("/ui/events", (c) => {
    return c.body(
      new ReadableStream({
        start(controller) {
          const interval = setInterval(() => {
            const stats = db
              .prepare("SELECT COUNT(*) as count FROM knowledge_index WHERE enable = 1")
              .get() as { count: number };
            controller.enqueue(`event: stats\ndata: ${stats.count} entries\n\n`);
          }, 10000);

          c.req.raw.signal.addEventListener("abort", () => {
            clearInterval(interval);
          });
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
