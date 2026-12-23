import { DurableObject } from "cloudflare:workers";

export interface Env {
  GAME_ROOM: DurableObjectNamespace<GameRoom>;
  ASSETS?: Fetcher;
}

interface PlayerMeta {
  id: string;
  name: string;
  skin: string;
  team: string;
  ready: boolean;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  weapon: string;
  hp: number;
  shield: number;
}

export class GameRoom extends DurableObject<Env> {
  private players = new Map<string, PlayerMeta>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS joins (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL,
          skin TEXT NOT NULL,
          room TEXT NOT NULL,
          joined_at TEXT NOT NULL
        )
      `);
    });
    // Restore attached socket metadata after any hibernation wake-up
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment() as PlayerMeta | null;
      if (att && att.id) {
        this.players.set(att.id, att);
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Internal endpoint on "__STATS__" DO to record a join persistently
    if (url.pathname === "/internal/record" && request.method === "POST") {
      try {
        const body = (await request.json()) as { username?: string; skin?: string; room?: string };
        const username = String(body.username || "Player").slice(0, 16);
        const skin = String(body.skin || "soldier").slice(0, 20);
        const room = String(body.room || "PUBLIC").slice(0, 16);
        const joinedAt = new Date().toISOString();
        this.ctx.storage.sql.exec(
          "INSERT INTO joins (username, skin, room, joined_at) VALUES (?, ?, ?, ?)",
          username,
          skin,
          room,
          joinedAt
        );
        return Response.json({ ok: true });
      } catch {
        return Response.json({ ok: false }, { status: 400 });
      }
    }

    // Internal endpoint on "__STATS__" DO to read all recorded player joins
    if (url.pathname === "/internal/list") {
      const rows = this.ctx.storage.sql
        .exec<{ id: number; username: string; skin: string; room: string; joined_at: string }>(
          "SELECT id, username, skin, room, joined_at FROM joins ORDER BY id DESC LIMIT 200"
        )
        .toArray();
      const totalRow = this.ctx.storage.sql
        .exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM joins")
        .one();
      const uniqRow = this.ctx.storage.sql
        .exec<{ cnt: number }>("SELECT COUNT(DISTINCT LOWER(username)) AS cnt FROM joins")
        .one();
      return Response.json({
        total: totalRow ? totalRow.cnt : rows.length,
        uniquePlayers: uniqRow ? uniqRow.cnt : 0,
        joins: rows,
      });
    }

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const id = crypto.randomUUID().slice(0, 8);
    const name = (url.searchParams.get("name") || "Player").slice(0, 16);
    const skin = (url.searchParams.get("skin") || "soldier").slice(0, 20);
    const team = (url.searchParams.get("team") || "solo").slice(0, 10);
    const room = (url.searchParams.get("room") || "PUBLIC").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16) || "PUBLIC";

    // Persist join record to the global "__STATS__" Durable Object (non-blocking)
    try {
      const statsId = this.env.GAME_ROOM.idFromName("__STATS__");
      const statsStub = this.env.GAME_ROOM.get(statsId);
      this.ctx.waitUntil(
        statsStub.fetch("https://internal/internal/record", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: name, skin, room }),
        }).catch(() => {})
      );
    } catch {
      // ignore logging error
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const meta: PlayerMeta = {
      id,
      name,
      skin,
      team,
      ready: false,
      alive: true,
      x: 0,
      y: 3,
      z: 16,
      yaw: 0,
      pitch: 0,
      weapon: "ar",
      hp: 100,
      shield: 50,
    };

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(meta);
    this.players.set(id, meta);

    // Send welcome packet with your assigned ID + existing players
    server.send(
      JSON.stringify({
        type: "welcome",
        id,
        players: Array.from(this.players.values()),
      })
    );

    // Tell everyone else someone joined
    this.broadcast({ type: "player_join", player: meta }, id);

    console.log(
      JSON.stringify({ event: "player_join", id, name, skin, count: this.players.size })
    );

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void {
    if (typeof message !== "string") return;
    let msg: Record<string, any>;
    try {
      msg = JSON.parse(message);
    } catch {
      return;
    }

    const meta = ws.deserializeAttachment() as PlayerMeta | null;
    if (!meta) return;

    const current = this.players.get(meta.id) || meta;

    switch (msg.type) {
      case "meta": {
        if (typeof msg.name === "string") current.name = msg.name.slice(0, 16);
        if (typeof msg.skin === "string") current.skin = msg.skin.slice(0, 20);
        if (typeof msg.team === "string") current.team = msg.team.slice(0, 10);
        if (typeof msg.ready === "boolean") current.ready = msg.ready;
        this.players.set(current.id, current);
        ws.serializeAttachment(current);
        this.broadcast({ type: "player_meta", player: current }, current.id);
        break;
      }

      case "start_match": {
        const seed = Math.random();
        const stormX = Math.round((Math.random() * 44 - 22) * 10) / 10;
        const stormZ = Math.round((Math.random() * 44 - 22) * 10) / 10;
        for (const p of this.players.values()) {
          p.alive = true;
          p.ready = false;
        }
        this.broadcastAll({
          type: "match_start",
          seed,
          stormX,
          stormZ,
          botCount: Math.max(0, Math.min(15, Number(msg.botCount) || 8)),
          players: Array.from(this.players.values()),
        });
        console.log(
          JSON.stringify({ event: "match_start", players: this.players.size, stormX, stormZ })
        );
        break;
      }

      case "state": {
        current.x = Number(msg.x) || 0;
        current.y = Number(msg.y) || 0;
        current.z = Number(msg.z) || 0;
        current.yaw = Number(msg.yaw) || 0;
        current.pitch = Number(msg.pitch) || 0;
        current.weapon = typeof msg.weapon === "string" ? msg.weapon : "ar";
        current.hp = Number(msg.hp) ?? 100;
        current.shield = Number(msg.shield) ?? 0;
        current.alive = msg.alive !== false;
        this.players.set(current.id, current);
        this.broadcast({ type: "state", id: current.id, ...msg }, current.id);
        break;
      }

      // Fast relay for gameplay events
      case "shoot":
      case "hit":
      case "elim":
      case "build":
      case "chest": {
        this.broadcast({ ...msg, from: current.id, fromName: current.name }, current.id);
        break;
      }

      default:
        break;
    }
  }

  webSocketClose(ws: WebSocket): void {
    this.removeSocket(ws);
  }

  webSocketError(ws: WebSocket): void {
    this.removeSocket(ws);
  }

  private removeSocket(ws: WebSocket): void {
    const meta = ws.deserializeAttachment() as PlayerMeta | null;
    if (!meta) return;
    this.players.delete(meta.id);
    this.broadcast({ type: "player_leave", id: meta.id }, meta.id);
    console.log(JSON.stringify({ event: "player_leave", id: meta.id, count: this.players.size }));
  }

  private broadcast(payload: unknown, excludeId?: string): void {
    const text = JSON.stringify(payload);
    for (const sock of this.ctx.getWebSockets()) {
      const att = sock.deserializeAttachment() as PlayerMeta | null;
      if (excludeId && att && att.id === excludeId) continue;
      try {
        sock.send(text);
      } catch {
        // Socket closing
      }
    }
  }

  private broadcastAll(payload: unknown): void {
    const text = JSON.stringify(payload);
    for (const sock of this.ctx.getWebSockets()) {
      try {
        sock.send(text);
      } catch {
        // Socket closing
      }
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({ ok: true, game: "fortite" });
    }

    if (url.pathname === "/api/players") {
      const statsId = env.GAME_ROOM.idFromName("__STATS__");
      const statsStub = env.GAME_ROOM.get(statsId);
      return statsStub.fetch("https://internal/internal/list");
    }

    if (url.pathname === "/api/join" && request.method === "POST") {
      const statsId = env.GAME_ROOM.idFromName("__STATS__");
      const statsStub = env.GAME_ROOM.get(statsId);
      return statsStub.fetch("https://internal/internal/record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: request.body,
      });
    }

    if (url.pathname === "/players" || url.pathname === "/players/") {
      if (env.ASSETS) {
        return env.ASSETS.fetch(new Request(new URL("/players.html", url.origin), request));
      }
    }

    if (url.pathname === "/ws") {
      const rawRoom = (url.searchParams.get("room") || "PUBLIC").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16);
      const roomName = rawRoom || "PUBLIC";
      const id = env.GAME_ROOM.idFromName(roomName);
      const stub = env.GAME_ROOM.get(id);
      return stub.fetch(request);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not found", { status: 404 });
  },
};
