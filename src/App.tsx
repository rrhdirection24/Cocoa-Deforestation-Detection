import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Factory,
  Layers3,
  LocateFixed,
  MapPin,
  MapPinned,
  PencilLine,
  Plus,
  Save,
  Sparkles,
  Trees,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  Rectangle,
  TileLayer,
  useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

type RiskLevel = 'Low' | 'Medium' | 'High';
type MapPoint = [number, number];
type MapBounds = [[number, number], [number, number]];

type AreaData = {
  id: string;
  name: string;
  country: string;
  riskScore: number;
  alerts30d: number;
  cocoaDensity: 'Low' | 'Medium' | 'High';
  roadAccess: 'Far' | 'Moderate' | 'Near';
  forestEdgePressure: 'Low' | 'Medium' | 'High';
  explanation: string;
  evidence: string[];
  hotspotCount: number;
  satelliteConfidence: string;
  interventionTone: string;
  heroTag: string;
  mapCenter: MapPoint;
  mapZoom: number;
  focusBox: MapBounds;
  hotspots: Array<{
    id: string;
    position: MapPoint;
    severity: 'Low' | 'Medium' | 'High';
    label: string;
  }>;
};

type ManualVillageRecord = {
  id: string;
  areaId: string;
  gridId: string;
  lat: number;
  lng: number;
  villageName: string;
  contactName: string;
  buyerName: string;
  cocoaSituation: string;
  deforestationSituation: string;
  polygonImagery: string;
  interventionMeasures: string;
  interventionDate: string;
  notes: string;
  updatedAt: string;
};

type ManualVillageRecordForm = Omit<
  ManualVillageRecord,
  'id' | 'areaId' | 'gridId' | 'lat' | 'lng' | 'updatedAt'
>;

const GRID_STEP = 0.25;
const STORAGE_KEY = 'cocoa_frontier_manual_records';

const MOCK_DATA: Record<RiskLevel, AreaData> = {
  Low: {
    id: 'A1',
    name: 'Zone A',
    country: 'Ghana',
    riskScore: 28,
    alerts30d: 2,
    cocoaDensity: 'Low',
    roadAccess: 'Far',
    forestEdgePressure: 'Low',
    explanation:
      'This area shows a few recent vegetation alerts, but the cocoa expansion signal is still weak and frontier pressure remains limited.',
    evidence: [
      'Recent alerts are sparse and isolated',
      'Low cocoa plot density nearby',
      'Far from major roads and settlement edges',
    ],
    hotspotCount: 2,
    satelliteConfidence: 'Moderate',
    interventionTone: 'Monitor and validate',
    heroTag: 'Stable landscape',
    mapCenter: [8.2, -1.5],
    mapZoom: 4,
    focusBox: [
      [4.5, -10.5],
      [11.5, 2.5],
    ],
    hotspots: [
      {
        id: 'low-1',
        position: [7.95, -1.2],
        severity: 'Low',
        label: 'Small alert cluster',
      },
      {
        id: 'low-2',
        position: [6.8, -2.1],
        severity: 'Low',
        label: 'Sparse frontier signal',
      },
    ],
  },
  Medium: {
    id: 'B7',
    name: 'Zone B',
    country: "Cote d'Ivoire",
    riskScore: 63,
    alerts30d: 9,
    cocoaDensity: 'High',
    roadAccess: 'Moderate',
    forestEdgePressure: 'Medium',
    explanation:
      'This area is a plausible frontier expansion zone: cocoa density is high, new alerts cluster near forest edges, and access is improving.',
    evidence: [
      'Multiple alerts within the last 30 days',
      'High cocoa density in the surrounding landscape',
      'Moderate road access indicates frontier pressure',
    ],
    hotspotCount: 7,
    satelliteConfidence: 'High',
    interventionTone: 'Verify and engage',
    heroTag: 'Watchlist zone',
    mapCenter: [7.9, -5.2],
    mapZoom: 5,
    focusBox: [
      [4.0, -11.0],
      [11.0, 0.5],
    ],
    hotspots: [
      {
        id: 'med-1',
        position: [7.9, -5.2],
        severity: 'High',
        label: 'Core cocoa frontier',
      },
      {
        id: 'med-2',
        position: [7.0, -4.5],
        severity: 'Medium',
        label: 'Edge expansion signal',
      },
      {
        id: 'med-3',
        position: [8.3, -6.3],
        severity: 'Medium',
        label: 'Active vegetation loss',
      },
      {
        id: 'med-4',
        position: [6.4, -5.8],
        severity: 'Low',
        label: 'Nearby monitoring area',
      },
    ],
  },
  High: {
    id: 'C3',
    name: 'Zone C',
    country: "Cote d'Ivoire",
    riskScore: 91,
    alerts30d: 18,
    cocoaDensity: 'High',
    roadAccess: 'Near',
    forestEdgePressure: 'High',
    explanation:
      'This is a high-priority intervention candidate: repeated alerts, strong cocoa signal, and near-road access suggest rapid frontier deforestation risk.',
    evidence: [
      'Dense recent alert clusters',
      'Strong cocoa expansion signal',
      'Near-road access often accelerates clearing',
    ],
    hotspotCount: 14,
    satelliteConfidence: 'Very high',
    interventionTone: 'Escalate immediately',
    heroTag: 'Critical hotspot',
    mapCenter: [6.6, -6.0],
    mapZoom: 5,
    focusBox: [
      [3.8, -11.2],
      [10.8, 0.7],
    ],
    hotspots: [
      {
        id: 'high-1',
        position: [6.6, -6.0],
        severity: 'High',
        label: 'Rapid clearing front',
      },
      {
        id: 'high-2',
        position: [6.1, -5.1],
        severity: 'High',
        label: 'Near-road expansion',
      },
      {
        id: 'high-3',
        position: [7.4, -6.5],
        severity: 'High',
        label: 'Forest edge pressure',
      },
      {
        id: 'high-4',
        position: [5.7, -7.0],
        severity: 'Medium',
        label: 'Verification target',
      },
      {
        id: 'high-5',
        position: [7.0, -4.8],
        severity: 'Medium',
        label: 'Supplier due diligence zone',
      },
    ],
  },
};

const INTERVENTIONS: Record<RiskLevel, string[]> = {
  Low: [
    'Monitor monthly alert clusters around the forest edge.',
    'Refresh farm boundary records for the current season.',
    'Flag the area for routine buyer-side screening.',
  ],
  Medium: [
    'Schedule a field verification visit within 14 days.',
    'Notify the cooperative and request plot-level traceability checks.',
    'Compare recent alerts with farm registration and land records.',
  ],
  High: [
    'Trigger a 72-hour satellite and field verification review.',
    'Escalate to supplier due diligence and temporary sourcing hold.',
    'Cross-check boundaries, recent clearing, and community reports immediately.',
  ],
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function generateId() {
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function roundToGrid(value: number) {
  return Math.round(value / GRID_STEP) * GRID_STEP;
}

function snapToGrid(point: MapPoint): MapPoint {
  return [
    Number(roundToGrid(point[0]).toFixed(2)),
    Number(roundToGrid(point[1]).toFixed(2)),
  ];
}

function gridIdForPoint(point: MapPoint) {
  return `${point[0].toFixed(2)},${point[1].toFixed(2)}`;
}

function boundsForPoint(point: MapPoint): MapBounds {
  return [
    [
      Number((point[0] - GRID_STEP / 2).toFixed(2)),
      Number((point[1] - GRID_STEP / 2).toFixed(2)),
    ],
    [
      Number((point[0] + GRID_STEP / 2).toFixed(2)),
      Number((point[1] + GRID_STEP / 2).toFixed(2)),
    ],
  ];
}

function severityColor(level: 'Low' | 'Medium' | 'High') {
  if (level === 'Low') return '#22c55e';
  if (level === 'Medium') return '#f59e0b';
  return '#ef4444';
}

function loadManualRecords(): ManualVillageRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ManualVillageRecord[]) : [];
  } catch {
    return [];
  }
}

function emptyForm(): ManualVillageRecordForm {
  return {
    villageName: '',
    contactName: '',
    buyerName: '',
    cocoaSituation: '',
    deforestationSituation: '',
    polygonImagery: '',
    interventionMeasures: '',
    interventionDate: todayISO(),
    notes: '',
  };
}

function recordToForm(record: ManualVillageRecord): ManualVillageRecordForm {
  return {
    villageName: record.villageName,
    contactName: record.contactName,
    buyerName: record.buyerName,
    cocoaSituation: record.cocoaSituation,
    deforestationSituation: record.deforestationSituation,
    polygonImagery: record.polygonImagery,
    interventionMeasures: record.interventionMeasures,
    interventionDate: record.interventionDate,
    notes: record.notes,
  };
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
      {children}
    </div>
  );
}

function RiskPill({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${
        active
          ? 'border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10'
          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
      }`}
    >
      {children}
    </button>
  );
}

function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">{value}</div>
      <div className="mt-1 text-sm leading-6 text-slate-500">{hint}</div>
    </div>
  );
}

function FieldShell({
  label,
  icon,
  hint,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
        {icon}
        <span>{label}</span>
      </div>
      {children}
      {hint ? <p className="text-xs leading-5 text-slate-500">{hint}</p> : null}
    </div>
  );
}

function TextInput({
  label,
  icon,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <FieldShell label={label} icon={icon} hint={hint}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
      />
    </FieldShell>
  );
}

function TextArea({
  label,
  icon,
  value,
  onChange,
  placeholder,
  hint,
  rows = 3,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  rows?: number;
}) {
  return (
    <FieldShell label={label} icon={icon} hint={hint}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
      />
    </FieldShell>
  );
}

function MapClickCapture({ onPick }: { onPick: (point: MapPoint) => void }) {
  useMapEvents({
    click(e) {
      onPick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

function App() {
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('Medium');
  const [generated, setGenerated] = useState(false);
  const [manualRecords, setManualRecords] =
    useState<ManualVillageRecord[]>(loadManualRecords);
  const [selectedCell, setSelectedCell] = useState<MapPoint | null>(null);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [form, setForm] = useState<ManualVillageRecordForm>(emptyForm);

  const area = MOCK_DATA[riskLevel];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(manualRecords));
    } catch {
      // Ignore storage failures in demo mode.
    }
  }, [manualRecords]);

  useEffect(() => {
    setGenerated(false);
    setSelectedCell(null);
    setSelectedRecordId(null);
    setForm(emptyForm());
  }, [riskLevel]);

  const areaRecords = useMemo(
    () => manualRecords.filter((record) => record.areaId === area.id),
    [manualRecords, area.id]
  );

  const selectedGridId = selectedCell ? gridIdForPoint(selectedCell) : null;
  const selectedBounds = selectedCell ? boundsForPoint(selectedCell) : null;
  const selectedExistingRecord = selectedGridId
    ? areaRecords.find((record) => record.gridId === selectedGridId)
    : undefined;
  const selectedRecord = selectedRecordId
    ? areaRecords.find((record) => record.id === selectedRecordId)
    : selectedExistingRecord;

  const interventionPlan = useMemo(() => {
    const base = INTERVENTIONS[riskLevel];
    return generated ? base : [];
  }, [generated, riskLevel]);

  const riskTone =
    riskLevel === 'Low'
      ? 'from-emerald-500 to-green-500'
      : riskLevel === 'Medium'
      ? 'from-amber-500 to-orange-500'
      : 'from-rose-500 to-red-500';

  const summaryLabel =
    riskLevel === 'Low'
      ? 'Low urgency'
      : riskLevel === 'Medium'
      ? 'Action needed'
      : 'Immediate escalation';

  function openCell(point: MapPoint) {
    const snapped = snapToGrid(point);
    const gridId = gridIdForPoint(snapped);
    const existing = areaRecords.find((record) => record.gridId === gridId);

    setSelectedCell(snapped);
    if (existing) {
      setSelectedRecordId(existing.id);
      setForm(recordToForm(existing));
    } else {
      setSelectedRecordId(null);
      setForm({
        ...emptyForm(),
        interventionDate: todayISO(),
      });
    }
  }

  function openRecord(record: ManualVillageRecord) {
    setSelectedCell([record.lat, record.lng]);
    setSelectedRecordId(record.id);
    setForm(recordToForm(record));
  }

  function clearSelection() {
    setSelectedCell(null);
    setSelectedRecordId(null);
    setForm(emptyForm());
  }

  function saveRecord() {
    if (!selectedCell) return;

    const snapped = snapToGrid(selectedCell);
    const gridId = gridIdForPoint(snapped);
    const now = new Date().toISOString();
    const existing = areaRecords.find((record) => record.gridId === gridId);
    const recordId = existing?.id ?? selectedRecordId ?? generateId();

    const nextRecord: ManualVillageRecord = {
      id: recordId,
      areaId: area.id,
      gridId,
      lat: snapped[0],
      lng: snapped[1],
      villageName: form.villageName.trim() || `Grid cell ${gridId}`,
      contactName: form.contactName.trim(),
      buyerName: form.buyerName.trim(),
      cocoaSituation: form.cocoaSituation.trim(),
      deforestationSituation: form.deforestationSituation.trim(),
      polygonImagery: form.polygonImagery.trim(),
      interventionMeasures: form.interventionMeasures.trim(),
      interventionDate: form.interventionDate,
      notes: form.notes.trim(),
      updatedAt: now,
    };

    setManualRecords((prev) => {
      const filtered = prev.filter(
        (record) => !(record.areaId === area.id && record.gridId === gridId)
      );
      return [nextRecord, ...filtered];
    });
    setSelectedRecordId(nextRecord.id);
    setForm(recordToForm(nextRecord));
  }

  function deleteRecord(recordId: string) {
    setManualRecords((prev) => prev.filter((record) => record.id !== recordId));
    if (selectedRecordId === recordId) {
      clearSelection();
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#f8fafc,_#eef2ff_45%,_#f8fafc_100%)] text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>
              <Trees className="h-4 w-4" />
              Hackathon Demo
            </Badge>
            <Badge>
              <Sparkles className="h-4 w-4" />
              Live risk-state prototype
            </Badge>
            <Badge>
              <CheckCircle2 className="h-4 w-4" />
              Mock data only
            </Badge>
            <Badge>
              <LocateFixed className="h-4 w-4" />
              Click map to add village intelligence
            </Badge>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                Cocoa Frontier Deforestation Risk Radar
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">
                A clean, decision-ready demo that combines vegetation alerts,
                cocoa expansion priors, and accessibility signals to surface
                frontier hotspots, then lets the team attach village-level field
                intelligence directly to any grid cell.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Demo focus
              </div>
              <div className="mt-2 text-lg font-semibold text-slate-900">
                From alert to action
              </div>
              <div className="mt-1 text-sm leading-6 text-slate-600">
                Identify the area, explain the risk, add village notes, and
                suggest the next intervention.
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <MapPinned className="h-4 w-4" />
                  Spatial overview
                </div>
                <h2 className="mt-2 text-xl font-semibold text-slate-900">
                  Risk Map
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Risk state updates the map, evidence, and intervention
                  guidance in sync.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <RiskPill
                  active={riskLevel === 'Low'}
                  onClick={() => setRiskLevel('Low')}
                >
                  Low
                </RiskPill>
                <RiskPill
                  active={riskLevel === 'Medium'}
                  onClick={() => setRiskLevel('Medium')}
                >
                  Medium
                </RiskPill>
                <RiskPill
                  active={riskLevel === 'High'}
                  onClick={() => setRiskLevel('High')}
                >
                  High
                </RiskPill>
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
              <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 p-4 text-white shadow-inner">
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${riskTone} opacity-15`}
                />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:22px_22px] opacity-30" />

                <div className="relative flex items-start justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
                      <Layers3 className="h-3.5 w-3.5" />
                      {area.heroTag}
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-sm text-slate-300">
                      <MapPinned className="h-4 w-4" />
                      {area.country} · {area.name}
                    </div>
                    <div className="mt-2 text-2xl font-semibold sm:text-3xl">
                      Selected frontier zone
                    </div>
                    <div className="mt-2 max-w-md text-sm leading-6 text-slate-300">
                      The map is centered on West Africa and zooms into the
                      selected risk area. Click any hotspot or grid cell to
                      capture a village-level record.
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-right backdrop-blur">
                    <div className="text-xs uppercase tracking-[0.2em] text-slate-300">
                      Risk score
                    </div>
                    <div className="text-4xl font-bold">{area.riskScore}</div>
                  </div>
                </div>

                <div className="relative mt-5 h-[320px] overflow-hidden rounded-3xl border border-white/10">
                  <MapContainer
                    key={riskLevel}
                    center={area.mapCenter}
                    zoom={area.mapZoom}
                    scrollWheelZoom={false}
                    className="h-full w-full"
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <MapClickCapture onPick={openCell} />

                    <Rectangle
                      bounds={area.focusBox}
                      pathOptions={{
                        color: '#ffffff',
                        weight: 1,
                        fillColor: '#ffffff',
                        fillOpacity: 0.08,
                      }}
                    />

                    {selectedBounds ? (
                      <Rectangle
                        bounds={selectedBounds}
                        pathOptions={{
                          color: '#38bdf8',
                          weight: 2,
                          fillColor: '#38bdf8',
                          fillOpacity: 0.12,
                        }}
                      />
                    ) : null}

                    {area.hotspots.map((hotspot) => (
                      <CircleMarker
                        key={hotspot.id}
                        center={hotspot.position}
                        radius={
                          hotspot.severity === 'High'
                            ? 14
                            : hotspot.severity === 'Medium'
                            ? 10
                            : 7
                        }
                        pathOptions={{
                          color: severityColor(hotspot.severity),
                          fillColor: severityColor(hotspot.severity),
                          fillOpacity: 0.7,
                          weight: 2,
                        }}
                        eventHandlers={{
                          click: () => openCell(hotspot.position),
                        }}
                      >
                        <Popup>
                          <div className="space-y-1 text-sm">
                            <div className="font-semibold">{hotspot.label}</div>
                            <div>
                              Click to attach village notes to this grid cell.
                            </div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    ))}

                    {areaRecords.map((record) => (
                      <CircleMarker
                        key={record.id}
                        center={[record.lat, record.lng]}
                        radius={9}
                        pathOptions={{
                          color: '#38bdf8',
                          fillColor: '#38bdf8',
                          fillOpacity: 0.9,
                          weight: 2,
                        }}
                        eventHandlers={{
                          click: () => openRecord(record),
                        }}
                      >
                        <Popup>
                          <div className="space-y-1 text-sm">
                            <div className="font-semibold">
                              {record.villageName}
                            </div>
                            <div>{record.buyerName || 'Buyer not set'}</div>
                            <div className="text-slate-500">
                              Saved village intelligence record
                            </div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    ))}

                    {selectedCell ? (
                      <CircleMarker
                        center={selectedCell}
                        radius={6}
                        pathOptions={{
                          color: '#ffffff',
                          fillColor: '#ffffff',
                          fillOpacity: 1,
                          weight: 2,
                        }}
                      />
                    ) : null}
                  </MapContainer>

                  <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
                    Map and cards are synced to the selected risk level
                  </div>

                  <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-white/80 sm:text-sm">
                    <div className="rounded-2xl border border-white/10 bg-white/8 px-3 py-2 backdrop-blur">
                      Forest edge
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/8 px-3 py-2 backdrop-blur">
                      Road corridor
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/8 px-3 py-2 backdrop-blur">
                      Settlement fringe
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/8 px-3 py-2 backdrop-blur">
                      {areaRecords.length} village records
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-3">
                <MetricCard
                  label="Recent alerts (30d)"
                  value={String(area.alerts30d)}
                  hint="Mock integrated disturbance alerts"
                />
                <MetricCard
                  label="Cocoa density"
                  value={area.cocoaDensity}
                  hint="Approximate plot density signal"
                />
                <MetricCard
                  label="Road access"
                  value={area.roadAccess}
                  hint="Frontier accessibility proxy"
                />
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Layers3 className="h-4 w-4" />
                    Spatial layers
                  </div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <span>Vegetation alerts</span>
                      <span className="font-medium text-slate-900">Active</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <span>Cocoa prior</span>
                      <span className="font-medium text-slate-900">
                        {area.cocoaDensity}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <span>Intervention window</span>
                      <span className="font-medium text-slate-900">
                        {area.interventionTone}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <aside className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <BarChart3 className="h-4 w-4" />
                  Risk explanation
                </div>
                <h2 className="mt-2 text-xl font-semibold text-slate-900">
                  Why this area matters
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Evidence updates as the selected risk level changes.
                </p>
              </div>
              <div
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                  riskLevel === 'Low'
                    ? 'bg-emerald-50 text-emerald-700'
                    : riskLevel === 'Medium'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
                {summaryLabel}
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm leading-6 text-slate-700">
                {area.explanation}
              </p>
            </div>

            <div className="mt-4 space-y-3">
              {area.evidence.map((item) => (
                <div
                  key={item}
                  className="flex gap-3 rounded-2xl border border-slate-200 p-3 transition hover:bg-slate-50"
                >
                  <div className="mt-0.5 rounded-full bg-slate-900 p-1.5 text-white">
                    <Zap className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-sm leading-6 text-slate-600">{item}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-slate-500">Forest edge pressure</div>
                <div className="mt-1 font-semibold text-slate-900">
                  {area.forestEdgePressure}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-slate-500">Satellite confidence</div>
                <div className="mt-1 font-semibold text-slate-900">
                  {area.satelliteConfidence}
                </div>
              </div>
            </div>

            <button
              onClick={() => setGenerated(true)}
              className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lg transition ${
                generated
                  ? 'bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-500'
                  : 'bg-slate-900 shadow-slate-900/10 hover:bg-slate-800'
              }`}
            >
              {generated
                ? 'Regenerate intervention plan'
                : 'Generate intervention plan'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-slate-500" />
                AI intervention output
              </div>

              {generated ? (
                <div className="mt-3 space-y-2">
                  {interventionPlan.map((item, idx) => (
                    <div
                      key={item}
                      className="flex gap-3 rounded-2xl bg-slate-50 p-3"
                    >
                      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                        {idx + 1}
                      </div>
                      <p className="text-sm leading-6 text-slate-700">{item}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-500">
                  No intervention plan has been generated yet. Click the button
                  above to create three concise, action-oriented recommendations
                  for the selected risk level.
                </div>
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Users className="h-4 w-4 text-slate-500" />
                Village intelligence capture
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Click a hotspot or any grid cell on the map, then attach village
                contact, buyer, cocoa and deforestation notes, polygon imagery
                reference, and intervention actions.
              </p>

              {!selectedCell ? (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-500">
                  No grid cell is selected yet. Click a hotspot or any map cell
                  to create a new village record.
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <LocateFixed className="h-4 w-4 text-slate-500" />
                        Selected grid cell
                      </div>
                      <Badge>
                        <MapPin className="h-4 w-4" />
                        {selectedGridId}
                      </Badge>
                    </div>
                    <div className="mt-2 text-sm leading-6 text-slate-600">
                      <span className="font-medium text-slate-900">
                        Lat/Lng:
                      </span>{' '}
                      {selectedCell[0].toFixed(2)}, {selectedCell[1].toFixed(2)}
                      <br />
                      <span className="font-medium text-slate-900">
                        Status:
                      </span>{' '}
                      {selectedExistingRecord
                        ? 'Saved record found'
                        : 'New record ready to save'}
                    </div>
                  </div>

                  <div className="grid gap-4">
                    <TextInput
                      label="Village or settlement name"
                      icon={<MapPin className="h-4 w-4 text-slate-500" />}
                      value={form.villageName}
                      onChange={(value) =>
                        setForm((prev) => ({ ...prev, villageName: value }))
                      }
                      placeholder="For example, Bonoua North"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextInput
                        label="Local contact"
                        icon={<Users className="h-4 w-4 text-slate-500" />}
                        value={form.contactName}
                        onChange={(value) =>
                          setForm((prev) => ({ ...prev, contactName: value }))
                        }
                        placeholder="Contact person"
                      />
                      <TextInput
                        label="Buyer / cooperative"
                        icon={<Factory className="h-4 w-4 text-slate-500" />}
                        value={form.buyerName}
                        onChange={(value) =>
                          setForm((prev) => ({ ...prev, buyerName: value }))
                        }
                        placeholder="Buyer or cooperative name"
                      />
                    </div>

                    <TextArea
                      label="Local cocoa situation"
                      icon={<Trees className="h-4 w-4 text-slate-500" />}
                      value={form.cocoaSituation}
                      onChange={(value) =>
                        setForm((prev) => ({ ...prev, cocoaSituation: value }))
                      }
                      placeholder="Describe current cocoa planting, yields, age of trees, or expansion signals."
                      rows={3}
                    />

                    <TextArea
                      label="Local deforestation situation"
                      icon={
                        <AlertTriangle className="h-4 w-4 text-slate-500" />
                      }
                      value={form.deforestationSituation}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          deforestationSituation: value,
                        }))
                      }
                      placeholder="Describe clearing, encroachment, fire, logging, or no visible loss."
                      rows={3}
                    />

                    <TextInput
                      label="Polygon imagery reference"
                      icon={<Layers3 className="h-4 w-4 text-slate-500" />}
                      value={form.polygonImagery}
                      onChange={(value) =>
                        setForm((prev) => ({ ...prev, polygonImagery: value }))
                      }
                      placeholder="Image URL, file name, or sketch reference"
                      hint="Use this for polygon imagery, field photos, or a note to the team."
                    />

                    <TextArea
                      label="Intervention measures"
                      icon={<Sparkles className="h-4 w-4 text-slate-500" />}
                      value={form.interventionMeasures}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          interventionMeasures: value,
                        }))
                      }
                      placeholder="Example: scheduled field visit, cooperative outreach, boundary review, supplier follow-up."
                      rows={4}
                      hint="Write short action items separated by commas or line breaks."
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextInput
                        label="Intervention date"
                        icon={
                          <CalendarDays className="h-4 w-4 text-slate-500" />
                        }
                        value={form.interventionDate}
                        onChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            interventionDate: value,
                          }))
                        }
                        placeholder="YYYY-MM-DD"
                      />
                      <TextInput
                        label="Extra notes"
                        icon={<PencilLine className="h-4 w-4 text-slate-500" />}
                        value={form.notes}
                        onChange={(value) =>
                          setForm((prev) => ({ ...prev, notes: value }))
                        }
                        placeholder="Anything else the team should know"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={saveRecord}
                      className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-800"
                    >
                      <Save className="h-4 w-4" />
                      Save village record
                    </button>
                    <button
                      onClick={clearSelection}
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Plus className="h-4 w-4" />
                      Clear selection
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-slate-500" />
                Saved village records
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                These records are stored locally in the browser for the demo, so
                you can click back into them while presenting.
              </p>

              <div className="mt-4 space-y-3">
                {areaRecords.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-sm leading-6 text-slate-500">
                    No saved records in this area yet. Add one by selecting a
                    grid cell on the map.
                  </div>
                ) : (
                  areaRecords
                    .slice()
                    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                    .map((record) => (
                      <div
                        key={record.id}
                        className={`rounded-2xl border p-4 shadow-sm transition ${
                          selectedRecord?.id === record.id
                            ? 'border-slate-900 bg-slate-50'
                            : 'border-slate-200 bg-white hover:shadow-md'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {record.villageName}
                            </div>
                            <div className="mt-1 text-xs uppercase tracking-wide text-slate-500">
                              {record.gridId} · {record.interventionDate}
                            </div>
                          </div>
                          <div className="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
                            Saved
                          </div>
                        </div>

                        <div className="mt-3 grid gap-2 text-sm text-slate-600">
                          <div>
                            <span className="font-medium text-slate-900">
                              Contact:
                            </span>{' '}
                            {record.contactName || 'Not set'}
                          </div>
                          <div>
                            <span className="font-medium text-slate-900">
                              Buyer:
                            </span>{' '}
                            {record.buyerName || 'Not set'}
                          </div>
                          <div>
                            <span className="font-medium text-slate-900">
                              Cocoa:
                            </span>{' '}
                            {record.cocoaSituation || 'No note yet'}
                          </div>
                          <div>
                            <span className="font-medium text-slate-900">
                              Deforestation:
                            </span>{' '}
                            {record.deforestationSituation || 'No note yet'}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            onClick={() => openRecord(record)}
                            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                          >
                            <LocateFixed className="h-3.5 w-3.5" />
                            Open
                          </button>
                          <button
                            onClick={() => deleteRecord(record.id)}
                            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-slate-500" />
                Action summary
              </div>
              <div className="mt-3 text-sm leading-6 text-slate-600">
                Current priority:{' '}
                <span className="font-semibold text-slate-900">
                  {area.interventionTone}
                </span>
                <br />
                Hotspots detected:{' '}
                <span className="font-semibold text-slate-900">
                  {area.hotspotCount}
                </span>
                <br />
                Village records in this area:{' '}
                <span className="font-semibold text-slate-900">
                  {areaRecords.length}
                </span>
              </div>
            </div>
          </aside>
        </div>

        <footer className="mt-6 rounded-3xl border border-slate-200 bg-white p-4 text-sm text-slate-500 shadow-sm sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Mock data only. Designed for a hackathon demo and easy replacement
              with real geospatial layers.
            </span>
            <span className="font-medium text-slate-700">
              Built for rapid iteration · React + Tailwind
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
