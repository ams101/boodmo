import {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  getLatestSnapshot,
} from "@/lib/storage";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const vehicle = searchParams.get("vehicle") || "gypsy";

  try {
    const watchlist = await getWatchlist(vehicle);
    const snapshot = await getLatestSnapshot(vehicle);

    // Check which watchlist items are currently in stock
    const matches = [];
    if (snapshot && watchlist.length > 0) {
      for (const term of watchlist) {
        const found = snapshot.parts.filter(
          (p) =>
            p.name.toLowerCase().includes(term) ||
            p.category.toLowerCase().includes(term)
        );
        matches.push({
          term,
          inStock: found.length > 0,
          parts: found,
        });
      }
    }

    return Response.json({
      vehicle,
      watchlist,
      matches,
      snapshotDate: snapshot?.date,
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { vehicle = "gypsy", action, term } = await request.json();

  if (!term) {
    return Response.json({ error: "term is required" }, { status: 400 });
  }

  try {
    let list;
    if (action === "remove") {
      list = await removeFromWatchlist(vehicle, term);
    } else {
      list = await addToWatchlist(vehicle, term);
    }
    return Response.json({ ok: true, watchlist: list });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
