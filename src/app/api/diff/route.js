import { diffSnapshots } from "@/lib/boodmo";
import {
  getLatestSnapshot,
  getPreviousSnapshot,
  getSnapshotByKey,
} from "@/lib/storage";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const vehicle = searchParams.get("vehicle") || "gypsy";
  const fromKey = searchParams.get("from");
  const toKey = searchParams.get("to");

  try {
    let oldSnap, newSnap;

    if (fromKey && toKey) {
      oldSnap = await getSnapshotByKey(fromKey);
      newSnap = await getSnapshotByKey(toKey);
    } else {
      oldSnap = await getPreviousSnapshot(vehicle);
      newSnap = await getLatestSnapshot(vehicle);
    }

    if (!oldSnap || !newSnap) {
      return Response.json(
        {
          error: "Need at least 2 snapshots to diff",
          hasOld: !!oldSnap,
          hasNew: !!newSnap,
        },
        { status: 400 }
      );
    }

    const diff = diffSnapshots(oldSnap.parts, newSnap.parts);

    return Response.json({
      vehicle,
      from: { date: oldSnap.date, savedAt: oldSnap.savedAt },
      to: { date: newSnap.date, savedAt: newSnap.savedAt },
      diff: {
        ...diff,
        // Limit response size - top movers only
        stockChanges: {
          drops: diff.stockChanges.filter((s) => s.stockDiff < 0).slice(0, 20),
          gains: diff.stockChanges
            .filter((s) => s.stockDiff > 0)
            .sort((a, b) => b.stockDiff - a.stockDiff)
            .slice(0, 20),
          totalChanged: diff.stockChanges.length,
        },
      },
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
