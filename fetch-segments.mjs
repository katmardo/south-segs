// fetch-segments.mjs
// Fetches real Strava segment data and saves to src/data/segments.json
// Run once: node fetch-segments.mjs

import { writeFileSync } from "fs";

const ACCESS_TOKEN = "055d47ea5974c82b446fa128fe2c6b26f9e64e82";

const SEGMENT_GROUPS = [
  {
    color: "blue",
    prefix: "S",
    ids: [
      11895728,
      18779432,
      39663350,
      1332276,
      39499332,
      26938538,
      22659315,
      30471058,
      10768454,
      4821298,
    ],
  },
  {
    color: "red",
    prefix: "N",
    ids: [
      28905618,
      31546864,
      41697108,
      41684542,
      4749905,
      41701816,
      41696115,
      29231020,
      8378497,
      39523117,
    ],
  },
  {
    color: "black",
    prefix: "E",
    ids: [
      41697105,
      15898012,
      41701953,
      41703161,
      17268802,
      26285065,
      24530544,
      1078817,
      23218709,
      3815236,
    ],
  },
];

// Decode a Google-encoded polyline into [[lat, lng], ...] pairs
function decodePolyline(encoded) {
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    points.push([lat / 1e5, lng / 1e5]);
  }

  return points;
}

async function fetchSegment(id) {
  const res = await fetch(`https://www.strava.com/api/v3/segments/${id}`, {
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to fetch segment ${id}: ${res.status} ${text}`);
  }
  return res.json();
}

async function main() {
  const segments = [];

  for (const group of SEGMENT_GROUPS) {
    console.log(`\nFetching ${group.color} segments...`);
    for (let i = 0; i < group.ids.length; i++) {
      const id = group.ids[i];
      const segmentNumber = `${group.prefix}${i + 1}`;
      console.log(`  Fetching ${id} (${segmentNumber})...`);
      const data = await fetchSegment(id);

      const polylinePoints = decodePolyline(data.map.polyline);
      const distanceMiles = data.distance / 1609.344;

      segments.push({
        id: data.id,
        name: data.name,
        number: segmentNumber,
        color: group.color,
        distanceMiles: Math.round(distanceMiles * 100) / 100,
        startLat: data.start_latlng[0],
        startLng: data.start_latlng[1],
        endLat: data.end_latlng[0],
        endLng: data.end_latlng[1],
        polyline: polylinePoints,
      });

      console.log(`  ✓ ${segmentNumber}: ${data.name} (${distanceMiles.toFixed(2)} mi)`);
    }
  }

  writeFileSync("src/data/segments.json", JSON.stringify(segments, null, 2));

  console.log(
    `\nDone! Wrote ${segments.length} segments to src/data/segments.json`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
