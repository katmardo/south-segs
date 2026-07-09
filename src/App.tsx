import React, { useState, useRef, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import segmentsData from "./data/segments.json";

import {
  Paper,
  Stack,
  Typography,
  // Slider,
  IconButton,
  TextField,
  Autocomplete,
  Box,
  Button,
  Divider,
  Tooltip,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import ZoomOutMapIcon from "@mui/icons-material/ZoomOutMap";
import LayersIcon from "@mui/icons-material/Layers";

// ---- Types ----
type Segment = {
  id: number;
  name: string;
  number: string;
  color: "blue" | "red" | "black";
  distanceMiles: number;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  polyline: [number, number][];
};

const segments = segmentsData as Segment[];

// Compute bounds from all start AND end points
const allPoints: [number, number][] = segments.flatMap((s) => [
  [s.startLat, s.startLng],
  [s.endLat, s.endLng],
]);
const bounds = L.latLngBounds(allPoints);

// const MIN_DIST = 0;
// const MAX_DIST = Math.ceil(
//   Math.max(...segments.map((s) => s.distanceMiles))
// );

// ---- DivIcon factories ----
// Start: white fill, colored stroke matching the segment line
function makeStartIcon(dimmed: boolean, segColor: "blue" | "red" | "black"): L.DivIcon {
  const lineColor =
    segColor === "red" ? "#dc2626" : segColor === "black" ? "#374151" : "#2563eb";
  const fill = dimmed ? "#e5e7eb" : "#ffffff";
  const stroke = dimmed ? "#9ca3af" : lineColor;
  const opacity = dimmed ? 0.5 : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
    <defs>
      <filter id="s" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#00000055"/>
      </filter>
    </defs>
    <polygon points="2,1 15,8 2,15" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" opacity="${opacity}" filter="url(#s)"/>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10],
  });
}

// End: colored fill matching segment line, white stroke
function makeEndIcon(dimmed: boolean, segColor: "blue" | "red" | "black"): L.DivIcon {
  const lineColor =
    segColor === "red" ? "#dc2626" : segColor === "black" ? "#374151" : "#2563eb";
  const fill = dimmed ? "#d1d5db" : lineColor;
  const stroke = dimmed ? "#9ca3af" : "#ffffff";
  const opacity = dimmed ? 0.5 : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 13 13">
    <defs>
      <filter id="s" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#00000055"/>
      </filter>
    </defs>
    <rect x="1.5" y="1.5" width="10" height="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5" opacity="${opacity}" filter="url(#s)"/>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [13, 13],
    iconAnchor: [6, 6],
    popupAnchor: [0, -8],
  });
}

// ---- Map helpers ----
function FlyToSegment({ segment }: { segment: Segment | null }) {
  const map = useMap();

  useEffect(() => {
    if (segment) {
      const zoom = 14;
      const targetLatLng = L.latLng(segment.startLat, segment.startLng);
      const point = map.project(targetLatLng, zoom);
      const offsetPoint = point.subtract([0, 150]);
      const offsetLatLng = map.unproject(offsetPoint, zoom);
      map.flyTo(offsetLatLng, zoom, { duration: 1.5 });
    }
  }, [segment, map]);

  return null;
}

function MapController({
  flyHomeRef,
}: {
  flyHomeRef: React.MutableRefObject<(() => void) | null>;
}) {
  const map = useMap();
  flyHomeRef.current = () =>
    map.flyToBounds(bounds, { padding: [10, 10], duration: 1.2 });
  return null;
}

// ---- Start Marker (play triangle) ----
function StartMarker({
  segment,
  isSelected,
  dimmed,
}: {
  segment: Segment;
  isSelected: boolean;
  dimmed: boolean;
}) {
  const markerRef = useRef<L.Marker | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isSelected && markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [isSelected]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(
      `${segment.startLat.toFixed(6)}, ${segment.startLng.toFixed(6)}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <Marker
      ref={markerRef}
      position={[segment.startLat, segment.startLng]}
      icon={makeStartIcon(dimmed, segment.color)}
    >
      <Popup
        autoPanPaddingTopLeft={L.point(5, 80)}
        autoPanPaddingBottomRight={L.point(5, 20)}
      >
        <Stack spacing={1} sx={{ minWidth: 180 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            <a
              href={`https://www.strava.com/segments/${segment.id}`}
              target="_blank"
              rel="noreferrer"
            >
              {segment.name}
            </a>
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.7 }}>
            {segment.distanceMiles} mi · Start
          </Typography>
          <Divider />
          <Button variant="outlined" size="small" onClick={handleCopy} fullWidth>
            {copied ? "Copied!" : "Copy coordinates"}
          </Button>
          <Typography
            variant="caption"
            sx={{ textAlign: "center", opacity: 0.6, fontFamily: "monospace" }}
          >
            {segment.startLat.toFixed(5)}, {segment.startLng.toFixed(5)}
          </Typography>
        </Stack>
      </Popup>
    </Marker>
  );
}

// ---- End Marker (stop square) ----
function EndMarker({
  segment,
  dimmed,
}: {
  segment: Segment;
  dimmed: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(
      `${segment.endLat.toFixed(6)}, ${segment.endLng.toFixed(6)}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <Marker
      position={[segment.endLat, segment.endLng]}
      icon={makeEndIcon(dimmed, segment.color)}
    >
      <Popup
        autoPanPaddingTopLeft={L.point(5, 80)}
        autoPanPaddingBottomRight={L.point(5, 20)}
      >
        <Stack spacing={1} sx={{ minWidth: 180 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            <a
              href={`https://www.strava.com/segments/${segment.id}`}
              target="_blank"
              rel="noreferrer"
            >
              {segment.name}
            </a>
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.7 }}>
            {segment.distanceMiles} mi · End
          </Typography>
          <Divider />
          <Button variant="outlined" size="small" onClick={handleCopy} fullWidth>
            {copied ? "Copied!" : "Copy coordinates"}
          </Button>
          <Typography
            variant="caption"
            sx={{ textAlign: "center", opacity: 0.6, fontFamily: "monospace" }}
          >
            {segment.endLat.toFixed(5)}, {segment.endLng.toFixed(5)}
          </Typography>
        </Stack>
      </Popup>
    </Marker>
  );
}

// ---- App ----
function App() {
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);
  const [satellite, setSatellite] = useState(false);
  // const [distRange, setDistRange] = useState<number[]>([MIN_DIST, MAX_DIST]);

  const flyHomeRef = useRef<(() => void) | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const autocompleteInputRef = useRef<HTMLInputElement>(null);

  // Kill the page scrollbar so the map always fills the viewport
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.margin = "0";
    document.body.style.overflow = "hidden";
    document.body.style.margin = "0";
    return () => {
      document.documentElement.style.overflow = "";
      document.documentElement.style.margin = "";
      document.body.style.overflow = "";
      document.body.style.margin = "";
    };
  }, []);

  // Focus autocomplete when filters panel opens
  useEffect(() => {
    if (filtersOpen) {
      setTimeout(() => autocompleteInputRef.current?.focus(), 0);
    }
  }, [filtersOpen]);

  // Close panel on mousedown outside
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (toolbarRef.current?.contains(target)) return;
      if ((target as Element).closest?.(".MuiAutocomplete-popper")) return;
      if ((target as Element).closest?.(".MuiPopover-root")) return;
      if (filtersOpen && !filtersRef.current?.contains(target)) {
        setFiltersOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [filtersOpen]);

  // const isVisible = (seg: Segment) =>
  //   seg.distanceMiles >= distRange[0] && seg.distanceMiles <= distRange[1];
  // const visibleSegments = segments.filter(isVisible);

  return (
    <>
      {/* ---- Toolbar (top-right) ---- */}
      <Box
        ref={toolbarRef}
        sx={{
          position: "absolute",
          top: 16,
          right: 16,
          zIndex: 1200,
          display: "flex",
          gap: 1,
        }}
      >
        <Tooltip title="Search">
          <IconButton
            onClick={() => setFiltersOpen((v) => !v)}
            sx={{
              backgroundColor: "#ffffff",
              boxShadow: 5,
              "&:hover": { backgroundColor: "#e8e8e8b0" },
            }}
          >
            <SearchIcon />
          </IconButton>
        </Tooltip>

        <Tooltip title="Reset map view">
          <IconButton
            onClick={() => flyHomeRef.current?.()}
            sx={{
              backgroundColor: "#ffffff",
              boxShadow: 5,
              "&:hover": { backgroundColor: "#e8e8e8b0" },
            }}
          >
            <ZoomOutMapIcon />
          </IconButton>
        </Tooltip>

        <Tooltip title={satellite ? "Street map" : "Satellite"}>
          <IconButton
            onClick={() => setSatellite((v) => !v)}
            sx={{
              backgroundColor: satellite ? "#374151" : "#ffffff",
              color: satellite ? "#ffffff" : "rgba(0,0,0,0.54)",
              boxShadow: 5,
              "&:hover": { backgroundColor: satellite ? "#1f2937" : "#e8e8e8b0" },
            }}
          >
            <LayersIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* ---- Filters panel ---- */}
      {filtersOpen && (
        <Box
          ref={filtersRef}
          sx={{
            position: "absolute",
            top: 72,
            right: 16,
            zIndex: 1200,
            width: 280,
            pointerEvents: "auto",
          }}
        >
          <Paper sx={{ p: 2.5, position: "relative" }} elevation={3}>
            <Stack spacing={2.5}>
              {/* Segment search */}
              <Autocomplete
                options={[...segments].sort((a, b) => {
                  const order: Record<string, number> = { S: 0, N: 1, E: 2 };
                  const prefixA = a.number[0];
                  const prefixB = b.number[0];
                  if (prefixA !== prefixB) return order[prefixA] - order[prefixB];
                  return parseInt(a.number.slice(1)) - parseInt(b.number.slice(1));
                })}
                getOptionLabel={(option) => `${option.number} – ${option.name}`}
                filterOptions={(options, { inputValue }) => {
                  const q = inputValue.trim().toLowerCase();
                  if (!q) return options;
                  return options.filter((o) =>
                    o.number.toLowerCase().includes(q) ||
                    o.name.toLowerCase().includes(q)
                  );
                }}
                onChange={(_, value) => {
                  setSelectedSegment(value || null);
                  if (value) setFiltersOpen(false);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    inputRef={autocompleteInputRef}
                    label="Segment"
                    size="small"
                  />
                )}
              />

              {/* Distance slider — commented out
              <Box>
                <Typography variant="caption" sx={{ opacity: 0.7 }}>
                  Distance: {distRange[0].toFixed(1)}–{distRange[1].toFixed(1)} mi
                </Typography>
                <Box sx={{ px: 1, pt: 2 }}>
                  <Slider
                    value={distRange}
                    onChange={(_, v) => setDistRange(v as number[])}
                    min={MIN_DIST}
                    max={MAX_DIST}
                    step={0.5}
                    valueLabelDisplay="auto"
                    valueLabelFormat={(v) => `${v} mi`}
                    sx={{
                      "& .MuiSlider-valueLabel": {
                        fontSize: 11,
                        padding: "2px 6px",
                      },
                    }}
                  />
                </Box>
                <Typography variant="caption" sx={{ opacity: 0.5 }}>
                  {visibleSegments.length} of {segments.length} segments shown
                </Typography>
              </Box>
              */}
            </Stack>

            <Box
              onClick={() => setFiltersOpen(false)}
              onKeyDown={(e) => e.key === "Enter" && setFiltersOpen(false)}
              tabIndex={0}
              role="button"
              aria-label="Close"
              sx={{
                position: "absolute",
                top: 4,
                right: 8,
                cursor: "pointer",
                color: "#aaa",
                fontSize: 18,
                lineHeight: 1,
                "&:hover": { color: "#555" },
              }}
            >
              ×
            </Box>
          </Paper>
        </Box>
      )}

      <MapContainer
        bounds={bounds}
        boundsOptions={{ padding: [10, 10] }}
        zoomControl={false}
        style={{ height: "100vh", width: "100%", overflow: "hidden" }}
      >
        <FlyToSegment segment={selectedSegment} />
        <MapController flyHomeRef={flyHomeRef} />

        {satellite ? (
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        ) : (
          <TileLayer
            attribution="&copy; OpenStreetMap contributors &copy; CARTO"
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />
        )}

        {segments.map((seg) => {
          const dimmed = false;
          // const dimmed = !isVisible(seg);
          const activeColor =
            seg.color === "red"
              ? "#dc2626"
              : seg.color === "black"
                ? "#374151"
                : "#2563eb";
          return (
            <React.Fragment key={seg.name}>
              <Polyline
                positions={seg.polyline}
                pathOptions={{
                  color: activeColor,
                  weight: 3,
                  opacity: 0.85,
                }}
              />
              <StartMarker
                segment={seg}
                isSelected={selectedSegment?.name === seg.name}
                dimmed={dimmed}
              />
              <EndMarker segment={seg} dimmed={dimmed} />
            </React.Fragment>
          );
        })}
      </MapContainer>
    </>
  );
}

export default App;
