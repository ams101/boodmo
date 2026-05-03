import { kv } from "@vercel/kv";

// Snapshot keys: snapshot:{vehicle}:latest, snapshot:{vehicle}:{date}
// Index key: snapshots:{vehicle} -> list of dates

export async function saveSnapshot(vehicle, data) {
  const date = new Date().toISOString().split("T")[0];
  const timeKey = `snapshot:${vehicle}:${date}:${Date.now()}`;
  const latestKey = `snapshot:${vehicle}:latest`;
  const prevKey = `snapshot:${vehicle}:previous`;
  const indexKey = `snapshots:${vehicle}`;

  // Move current latest to previous
  const currentLatest = await kv.get(latestKey);
  if (currentLatest) {
    await kv.set(prevKey, currentLatest);
  }

  // Save new snapshot
  const snapshot = { ...data, date, savedAt: new Date().toISOString() };
  await kv.set(latestKey, snapshot);
  await kv.set(timeKey, snapshot);

  // Update index (keep last 60 entries)
  let index = (await kv.get(indexKey)) || [];
  index.push({ key: timeKey, date, savedAt: snapshot.savedAt, total: data.total });
  if (index.length > 60) index = index.slice(-60);
  await kv.set(indexKey, index);

  return { key: timeKey, date, total: data.total };
}

export async function getLatestSnapshot(vehicle) {
  return kv.get(`snapshot:${vehicle}:latest`);
}

export async function getPreviousSnapshot(vehicle) {
  return kv.get(`snapshot:${vehicle}:previous`);
}

export async function getSnapshotByKey(key) {
  return kv.get(key);
}

export async function getSnapshotIndex(vehicle) {
  return (await kv.get(`snapshots:${vehicle}`)) || [];
}

// Watchlist
export async function getWatchlist(vehicle) {
  return (await kv.get(`watchlist:${vehicle}`)) || [];
}

export async function addToWatchlist(vehicle, partName) {
  const list = await getWatchlist(vehicle);
  if (!list.includes(partName.toLowerCase())) {
    list.push(partName.toLowerCase());
    await kv.set(`watchlist:${vehicle}`, list);
  }
  return list;
}

export async function removeFromWatchlist(vehicle, partName) {
  let list = await getWatchlist(vehicle);
  list = list.filter((p) => p !== partName.toLowerCase());
  await kv.set(`watchlist:${vehicle}`, list);
  return list;
}
