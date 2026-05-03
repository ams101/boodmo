const BOODMO_BASE = "https://boodmo.com/api/v1/customer/api/catalog/part/list";

const VEHICLES = {
  gypsy: { name: "Maruti Gypsy 1.3L 4WD MT", modificationId: 72866 },
  octavia_elegance: { name: "Skoda Octavia 2.0L TDI Elegance AT", modificationId: 74835 },
  octavia_style: { name: "Skoda Octavia 2.0L TDI Style MT", modificationId: 76193 },
};

async function fetchFBBParts(modificationId) {
  const parts = [];
  let page = 1;
  let total = null;

  while (true) {
    const url = `${BOODMO_BASE}?filter%5Bmodification%5D=${modificationId}&filter%5BfulfilledByBoodmo%5D=1&page%5Boffset%5D=${page}&page%5Blimit%5D=100`;

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36",
        Accept: "application/json",
        Referer: "https://boodmo.com/",
      },
    });

    if (!res.ok) {
      throw new Error(`Boodmo API error: ${res.status} on page ${page}`);
    }

    const data = await res.json();

    if (total === null) {
      total = data.list.size;
    }

    const items = data.items || [];
    if (items.length === 0) break;

    for (const item of items) {
      parts.push({
        id: String(item.id),
        name: item.name,
        brand: item.brand.name,
        oem: item.brand.oem || false,
        number: item.number,
        price: item.offer.price / 100,
        mrp: item.offer.mrp / 100,
        stock: item.offer.stockQuantity,
        category: (item.categories || []).map((c) => c.name).join(" > "),
        dispatchDays: item.offer.deliveryDispatchDays,
        logisticsDays: item.offer.deliveryLogisticDays,
        warehouse: item.offer.seller.name,
        slug: item.slug,
      });
    }

    if (parts.length >= total) break;
    page++;

    // Rate limit: 1s between pages
    await new Promise((r) => setTimeout(r, 1000));
  }

  return { parts, total, fetchedAt: new Date().toISOString() };
}

function diffSnapshots(oldParts, newParts) {
  const oldMap = Object.fromEntries(oldParts.map((p) => [p.id, p]));
  const newMap = Object.fromEntries(newParts.map((p) => [p.id, p]));

  const oldIds = new Set(Object.keys(oldMap));
  const newIds = new Set(Object.keys(newMap));

  const dropped = [...oldIds]
    .filter((id) => !newIds.has(id))
    .map((id) => oldMap[id])
    .sort((a, b) => a.category.localeCompare(b.category));

  const added = [...newIds]
    .filter((id) => !oldIds.has(id))
    .map((id) => newMap[id])
    .sort((a, b) => a.category.localeCompare(b.category));

  const priceChanges = [];
  const stockChanges = [];

  for (const id of oldIds) {
    if (!newIds.has(id)) continue;
    const op = oldMap[id];
    const np = newMap[id];

    if (op.price !== np.price) {
      const diff = np.price - op.price;
      const pct = op.price > 0 ? (diff / op.price) * 100 : 0;
      priceChanges.push({
        ...np,
        oldPrice: op.price,
        newPrice: np.price,
        priceDiff: diff,
        pricePct: pct,
      });
    }

    if (op.stock !== np.stock) {
      stockChanges.push({
        ...np,
        oldStock: op.stock,
        newStock: np.stock,
        stockDiff: np.stock - op.stock,
      });
    }
  }

  priceChanges.sort((a, b) => b.pricePct - a.pricePct);
  stockChanges.sort((a, b) => a.stockDiff - b.stockDiff);

  return {
    oldCount: oldParts.length,
    newCount: newParts.length,
    dropped,
    added,
    priceChanges,
    stockChanges,
    common: oldIds.size - dropped.length,
  };
}

module.exports = { fetchFBBParts, diffSnapshots, VEHICLES };
