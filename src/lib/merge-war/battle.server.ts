import { sql, hasDatabase, ensureSchema } from "@/lib/db.server";
import { requireUserId } from "@/lib/auth.server";
import { getMarketCoins } from "@/lib/market/market.server";
import { getTokenIntel } from "@/lib/market/token-intel.server";
import { rankTop100 } from "@/lib/memewar/top100";
import { applyFieldAction, battleWeek, newField, radiationRing, CONTRIBUTION_CAP, type ArmyCoin, type Field, type FieldAction, type BattleSession } from "./engine";

function session(row: Record<string, unknown>): BattleSession {
  const start = new Date(String(row.week_start)).getTime();
  return { id: String(row.id), revision: Number(row.revision), field: row.board_state as Field, catalog: row.catalog as ArmyCoin[], contribution: Number(row.contribution), wins: Number(row.wins), freePacks: Number(row.free_packs), deserter: Boolean(row.deserter), endsAt: start + 7 * 86400_000 };
}
export async function armyCatalog(): Promise<ArmyCoin[]> {
  const all = rankTop100(await getMarketCoins());
  const locket = all.find(c => c.symbol.replace(/^\$/, "").toUpperCase() === "LOCKET");
  const selected = [ ...(locket ? [locket] : []), ...all.filter(c => c.master !== locket?.master).slice(0, locket ? 7 : 8) ];
  return Promise.all(selected.map(async c => {
    const intel = await getTokenIntel(c.master).catch(() => null);
    return { ...c, change24h: intel?.change24h ?? null, volumeX: intel?.volumeX ?? 0 };
  }));
}
async function owner() {
  if (!hasDatabase()) throw new Error("Battle service unavailable");
  const userId = await requireUserId();
  await ensureSchema();
  return userId;
}
export async function getMyBattle(): Promise<BattleSession | null> {
  const userId = await owner();
  const week = battleWeek(Date.now());
  const r = await sql`SELECT * FROM public.merge_war_sessions WHERE user_id = ${userId} AND week_start = ${new Date(week.startsAt).toISOString()} LIMIT 1`;
  return r.rows[0] ? session(r.rows[0]) : null;
}
export async function enlistArmy(master: string): Promise<BattleSession> {
  const userId = await owner();
  const existing = await getMyBattle();
  if (existing) { if (existing.field.army !== master) throw new Error("Use the deserter action to switch during a battle"); return existing; }
  const catalog = await armyCatalog();
  const army = catalog.find(c => c.master === master);
  if (!army) throw new Error("Army no longer in the live catalog");
  const week = battleWeek(Date.now());
  const field = newField(master, catalog, radiationRing(Date.now(), week.startsAt));
  const r = await sql`INSERT INTO public.merge_war_sessions(user_id, week_start, army_master, army_symbol, catalog, board_state)
    VALUES (${userId}, ${new Date(week.startsAt).toISOString()}, ${master}, ${army.symbol}, ${JSON.stringify(catalog)}::jsonb, ${JSON.stringify(field)}::jsonb)
    ON CONFLICT(user_id, week_start) DO UPDATE SET updated_at = merge_war_sessions.updated_at RETURNING *`;
  const row = r.rows[0]; if (!row) throw new Error("Could not enlist"); return session(row);
}
export async function battleAction(id: string, revision: number, action: FieldAction) {
  const userId = await owner();
  const r = await sql`SELECT * FROM public.merge_war_sessions WHERE id = ${id}::uuid AND user_id = ${userId} LIMIT 1`;
  const row = r.rows[0]; if (!row) throw new Error("Battle not found");
  const current = session(row);
  if (current.revision !== revision) return { session: current, kind: "none", error: "Board refreshed after another action", artillery: false, glory: 0 };
  if (Date.now() >= current.endsAt) throw new Error("Weekly battle closed; enlist for the new week");
  const result = applyFieldAction(current.field, action, current.catalog, radiationRing(Date.now(), current.endsAt - 7 * 86400_000));
  if (result.error) return { session: current, kind: result.kind, error: result.error, artillery: false, glory: 0 };
  const switching = action.type === "switch" && action.army !== current.field.army;
  const deserter = current.deserter || switching;
  const won = current.field.status !== "won" && result.field.status === "won";
  const eligibleWin = won && !deserter && current.wins < 8;
  const glory = eligibleWin ? 35 : 0;
  const contribution = switching || deserter ? 0 : Math.min(CONTRIBUTION_CAP, current.contribution + result.points + (eligibleWin ? 50 : 0));
  const army = current.catalog.find(c => c.master === result.field.army);
  // Compare-and-swap plus event and Glory update are ONE statement: replays/concurrent requests cannot pay twice.
  const saved = await sql`WITH changed AS (
    UPDATE public.merge_war_sessions SET board_state = ${JSON.stringify(result.field)}::jsonb,
      army_master = ${result.field.army}, army_symbol = ${army?.symbol ?? ""}, revision = revision + 1,
      contribution = ${contribution}, wins = wins + ${eligibleWin ? 1 : 0}, free_packs = free_packs + ${eligibleWin ? 1 : 0},
      deserter = ${deserter}, updated_at = now()
    WHERE id = ${id}::uuid AND user_id = ${userId} AND revision = ${revision} RETURNING *
  ), reward AS (
    UPDATE progress SET glory = glory + ${glory}, updated_at = now()
    WHERE user_id = ${userId} AND EXISTS(SELECT 1 FROM changed) AND ${glory} > 0 RETURNING user_id
  ), event AS (
    INSERT INTO public.merge_war_events(session_id, army_master, army_symbol, action, tier)
    SELECT id, army_master, army_symbol, ${won ? "victory" : result.artillery ? "artillery" : result.kind}, ${result.tier} FROM changed
    WHERE ${["merge", "absorb"].includes(result.kind)} RETURNING id
  ) SELECT * FROM changed`;
  const updated = saved.rows[0];
  if (!updated) return { session: await getMyBattle(), kind: "none", error: "Board changed; try again", artillery: false, glory: 0 };
  return { session: session(updated), kind: result.kind, error: null, artillery: result.artillery, glory };
}
export async function armyOverview() {
  if (!hasDatabase()) return { standings: [], feed: [], available: false };
  const week = battleWeek(Date.now());
  const start = new Date(week.startsAt).toISOString();
  const [standings, events] = await Promise.all([
    sql`SELECT army_master AS master, max(army_symbol) AS symbol, sum(contribution)::int AS score, count(*) FILTER(WHERE NOT deserter)::int AS soldiers,
      sum(wins)::int AS wins FROM public.merge_war_sessions WHERE week_start = ${start} GROUP BY army_master ORDER BY score DESC LIMIT 100`,
    sql`SELECT army_symbol AS symbol, army_master AS master, action, tier, created_at FROM public.merge_war_events WHERE created_at >= ${start} ORDER BY created_at DESC LIMIT 20`,
  ]);
  return { standings: standings.rows.map(r => ({ master: String(r.master), symbol: String(r.symbol), score: Number(r.score), soldiers: Number(r.soldiers), wins: Number(r.wins) })),
    feed: events.rows.map(r => ({ master: String(r.master), symbol: String(r.symbol), action: String(r.action), tier: Number(r.tier), at: new Date(String(r.created_at)).getTime() })), available: true };
}
export async function squadMessages(master: string) {
  const userId = await owner();
  const current = await getMyBattle();
  if (!current || current.field.army !== master || current.deserter) throw new Error("Enlist in this army to join its squad");
  const r = await sql`SELECT c.message, c.created_at, COALESCE(u.username, u.first_name, 'Soldier') AS name, (c.user_id = ${userId}) AS mine
    FROM public.merge_war_chat c LEFT JOIN users u ON u.id = c.user_id WHERE c.army_master = ${master} ORDER BY c.created_at DESC LIMIT 30`;
  return r.rows.map(r => ({ message: String(r.message), name: String(r.name), mine: Boolean(r.mine), at: new Date(String(r.created_at)).getTime() })).reverse();
}
export async function postSquadMessage(master: string, message: string) {
  const userId = await owner();
  const current = await getMyBattle();
  if (!current || current.field.army !== master || current.deserter) throw new Error("Enlist in this army to join its squad");
  await sql`INSERT INTO public.merge_war_chat(user_id, army_master, message) VALUES (${userId}, ${master}, ${message})`;
  return squadMessages(master);
}
