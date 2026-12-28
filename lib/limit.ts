// Visitors share the owner's paid API quotas. Counts are per server instance, so this slows abuse rather than prevents it.
const hits = new Map<string, number[]>();
export function limited(bucket: string, req: Request, perVisitor: number, total: number) {
  const since = Date.now() - 36e5;
  const key = `${bucket}:${req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"}`;
  const recent = (hits.get(key) || []).filter(t => t > since);
  const all = [...hits].reduce((n, [k, l]) => n + (k.startsWith(`${bucket}:`) ? l.filter(t => t > since).length : 0), 0);
  if (recent.length >= perVisitor || all >= total) return true;
  hits.set(key, [...recent, Date.now()]);
  return false;
}
