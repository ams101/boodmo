import { getLatestSnapshot } from "@/lib/storage";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const vehicle = searchParams.get("vehicle") || "gypsy";
  const q = (searchParams.get("q") || "").toLowerCase();
  const category = (searchParams.get("category") || "").toLowerCase();
  const brand = (searchParams.get("brand") || "").toLowerCase();
  const oem = searchParams.get("oem");
  const maxPrice = searchParams.get("maxPrice")
    ? Number(searchParams.get("maxPrice"))
    : null;
  const minStock = searchParams.get("minStock")
    ? Number(searchParams.get("minStock"))
    : null;

  try {
    const snapshot = await getLatestSnapshot(vehicle);
    if (!snapshot) {
      return Response.json({ error: "No snapshot available" }, { status: 404 });
    }

    let results = snapshot.parts;

    if (q) {
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.number.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
      );
    }
    if (category) {
      results = results.filter((p) =>
        p.category.toLowerCase().includes(category)
      );
    }
    if (brand) {
      results = results.filter((p) =>
        p.brand.toLowerCase().includes(brand)
      );
    }
    if (oem === "true") {
      results = results.filter((p) => p.oem);
    }
    if (maxPrice) {
      results = results.filter((p) => p.price <= maxPrice);
    }
    if (minStock) {
      results = results.filter((p) => p.stock >= minStock);
    }

    return Response.json({
      vehicle,
      date: snapshot.date,
      savedAt: snapshot.savedAt,
      query: { q, category, brand, oem, maxPrice, minStock },
      count: results.length,
      totalCatalog: snapshot.parts.length,
      results,
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
