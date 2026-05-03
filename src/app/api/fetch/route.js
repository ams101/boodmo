import { fetchFBBParts, VEHICLES } from "@/lib/boodmo";
import { saveSnapshot, getLatestSnapshot } from "@/lib/storage";

export const maxDuration = 60;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const vehicle = searchParams.get("vehicle") || "gypsy";
  const apiKey = searchParams.get("key");

  if (apiKey !== process.env.API_KEY) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = VEHICLES[vehicle];
  if (!config) {
    return Response.json(
      { error: "Unknown vehicle", available: Object.keys(VEHICLES) },
      { status: 400 }
    );
  }

  try {
    const data = await fetchFBBParts(config.modificationId);
    const saved = await saveSnapshot(vehicle, data);

    return Response.json({
      ok: true,
      vehicle: config.name,
      total: data.total,
      fetched: data.parts.length,
      savedAs: saved.key,
      date: saved.date,
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
