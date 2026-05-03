import { getSnapshotIndex, getLatestSnapshot } from "@/lib/storage";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const vehicle = searchParams.get("vehicle") || "gypsy";
  const full = searchParams.get("full") === "true";

  try {
    const index = await getSnapshotIndex(vehicle);

    if (full) {
      const latest = await getLatestSnapshot(vehicle);
      return Response.json({
        vehicle,
        snapshots: index,
        latest: latest
          ? {
              date: latest.date,
              savedAt: latest.savedAt,
              total: latest.total,
              parts: latest.parts,
            }
          : null,
      });
    }

    return Response.json({ vehicle, snapshots: index });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
