import { fetchFBBParts, VEHICLES } from "@/lib/boodmo";
import { saveSnapshot } from "@/lib/storage";

export const maxDuration = 120;

export async function GET(request) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = {};

  for (const [key, config] of Object.entries(VEHICLES)) {
    try {
      const data = await fetchFBBParts(config.modificationId);
      const saved = await saveSnapshot(key, data);
      results[key] = { ok: true, total: data.total, savedAs: saved.key };
    } catch (err) {
      results[key] = { ok: false, error: err.message };
    }
    // Wait between vehicles to avoid rate limiting
    await new Promise((r) => setTimeout(r, 5000));
  }

  return Response.json({ results, timestamp: new Date().toISOString() });
}
