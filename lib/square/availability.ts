import { createHash, timingSafeEqual } from "node:crypto";

export const STUDIO_TIME_ZONE = "America/New_York";
export const ALEX_TEAM_MEMBER_ID = "TMMUoqWSdzZHzw5D";
export const DEFAULT_SQUARE_LOCATION_ID = "L3SN2SYR67KKJ";
export const SQUARE_AVAILABILITY_PATH = "/v2/bookings/availability/search";
export const SQUARE_VERSION = "2025-01-23";
export const VAPI_CALENDAR_FALLBACK =
  "I couldn't reach the live calendar right now, so I can take your info and have Alex call you back with his next opening.";

const MIN_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_WINDOW_MS = 32 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS_SPOKEN = 3;
const MAX_TIMES_PER_DAY = 4;
const NEXT_DAY_FALLBACK_SLOTS = 3;

const TATTOO_VARIATIONS: Record<number, { id: string; name: string; durationMinutes: number }> = {
  1: { id: "WBRBWPWGJ3C3EX6RYWQ6QBYG", name: "1 Hour Tattoo", durationMinutes: 60 },
  2: { id: "5MVG75PEWCWDJ55JM5NE45DV", name: "2 Hour Tattoo", durationMinutes: 120 },
  3: { id: "LA2J5RYMWORUSO5FE74UPHH4", name: "3 Hour Tattoo", durationMinutes: 180 },
  4: { id: "U32QAJKQKGE7YINJG26G34CK", name: "4 Hour Tattoo", durationMinutes: 240 },
  5: { id: "IY2MDJNVCBY6SWFDYF5RWNL5", name: "5 Hour Tattoo", durationMinutes: 300 },
  6: { id: "7S323HVVO5AX3PBV4MZROJ5W", name: "6 Hour Tattoo", durationMinutes: 360 },
};

const TOUCH_UP = { id: "TJALHDGGL3X7IKBSQUX5S3Y4", name: "Touch Up", durationMinutes: 30 };
const CONSULT = { id: "WNGHHMEOIXKRIFBKFG2GGJ7P", name: "Consultation", durationMinutes: 30 };
const PIERCING_VARIATIONS = {
  ear: { id: "2MK33DNBWBR3DDDFOVFYT2U7", name: "Ear Piercing", durationMinutes: 15 },
  nose: { id: "OZLN7M6HN47UJZIEEEHLBGAV", name: "Nose Piercing", durationMinutes: 20 },
  eyebrow: { id: "QLXNA2VJHXFRSIFLR4J2D4YD", name: "Eyebrow Piercing", durationMinutes: 20 },
} as const;

export type ServiceType = "tattoo" | "piercing" | "consult" | "touch_up";
export type AvailabilityRange = "today" | "tomorrow" | "this_week" | "next" | "specific_date";
export type PiercingKind = "ear" | "nose" | "eyebrow" | "general";

export type AvailabilityQuery = {
  service_type?: unknown;
  hours?: unknown;
  piercing_type?: unknown;
  range?: unknown;
  date?: unknown;
};

export type ResolvedService = {
  type: ServiceType;
  name: string;
  variationId: string;
  durationMinutes: number;
  hours: number | null;
  piercingType: PiercingKind | null;
  piercingFallback: boolean;
};

export type SearchWindow = {
  startAt: string;
  endAt: string;
  filterDate: string | null;
  filterFrom: string | null;
  filterTo: string | null;
  includeNextDayIfEmpty: boolean;
  outOfRange: boolean;
};

export type AvailabilitySlot = {
  startAt: string;
  startAtEastern: string;
  date: string;
  time: string;
  weekday: string;
};

type SquareAvailability = {
  start_at?: string;
  location_id?: string;
  appointment_segments?: { team_member_id?: string; service_variation_id?: string }[];
};

type SquareSearchPayload = {
  availabilities?: SquareAvailability[];
  errors?: { detail?: string; code?: string }[];
};

type ToolCall = {
  id: string;
  args: AvailabilityQuery;
};

export type AvailabilityEnv = {
  VAPI_TOOL_SECRET?: string;
  SQUARE_ACCESS_TOKEN?: string;
  SQUARE_LOCATION_ID?: string;
  SQUARE_ENVIRONMENT?: string;
};

export type AvailabilityDeps = {
  now?: Date;
  fetchImpl?: typeof fetch;
  env?: AvailabilityEnv;
};

function envOf(deps?: AvailabilityDeps): AvailabilityEnv {
  if (deps?.env) return deps.env;
  return {
    VAPI_TOOL_SECRET: process.env.VAPI_TOOL_SECRET,
    SQUARE_ACCESS_TOKEN: process.env.SQUARE_ACCESS_TOKEN,
    SQUARE_LOCATION_ID: process.env.SQUARE_LOCATION_ID,
    SQUARE_ENVIRONMENT: process.env.SQUARE_ENVIRONMENT,
  };
}

export function squareAvailabilityOrigin(environment: string | undefined) {
  return environment === "sandbox" ? "https://connect.squareupsandbox.com" : "https://connect.squareup.com";
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest();
}

export function secretsMatch(provided: string, expected: string) {
  return timingSafeEqual(sha256(provided), sha256(expected));
}

export function readProvidedSecret(request: Request) {
  const authorization = request.headers.get("authorization")?.trim() ?? "";
  if (authorization.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim();
  }
  return request.headers.get("x-vapi-secret")?.trim() ?? "";
}

export function authorizeVapiRequest(request: Request, secret: string | undefined): { ok: true } | { ok: false; status: 401 | 500; error: string } {
  if (!secret) {
    return { ok: false, status: 500, error: "Availability lookup is not configured." };
  }
  const provided = readProvidedSecret(request);
  if (!provided || !secretsMatch(provided, secret)) {
    return { ok: false, status: 401, error: "Unauthorized." };
  }
  return { ok: true };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function parseArguments(value: unknown): AvailabilityQuery {
  if (typeof value === "string") {
    try {
      return parseArguments(JSON.parse(value) as unknown);
    } catch {
      return {};
    }
  }
  const record = asRecord(value);
  if (!record) return {};
  return {
    service_type: record.service_type ?? record.serviceType,
    hours: record.hours,
    piercing_type: record.piercing_type ?? record.piercingType,
    range: record.range,
    date: record.date,
  };
}

function toolCallId(value: Record<string, unknown>) {
  if (typeof value.id === "string" && value.id) return value.id;
  const nested = asRecord(value.toolCall);
  if (nested && typeof nested.id === "string" && nested.id) return nested.id;
  return "";
}

function toolCallArgs(value: Record<string, unknown>) {
  if (value.arguments !== undefined) return parseArguments(value.arguments);
  const fn = asRecord(value.function);
  if (fn?.arguments !== undefined) return parseArguments(fn.arguments);
  const nested = asRecord(value.toolCall);
  if (nested) return toolCallArgs(nested);
  return {};
}

export function extractVapiToolCalls(body: unknown): ToolCall[] | null {
  const root = asRecord(body);
  const message = asRecord(root?.message);
  if (!message) return null;

  const list = Array.isArray(message.toolCallList)
    ? message.toolCallList
    : Array.isArray(message.toolWithToolCallList)
      ? message.toolWithToolCallList
      : null;
  if (!list) return null;

  return list.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) return [];
    return [{ id: toolCallId(record), args: toolCallArgs(record) }];
  });
}

function normalizeToken(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase().replace(/[_-]+/g, " ") : "";
}

export function resolveServiceType(value: unknown): ServiceType {
  const token = normalizeToken(value);
  if (token === "piercing" || token === "piercings") return "piercing";
  if (token === "consult" || token === "consultation" || token === "consultations") return "consult";
  if (token === "touch up" || token === "touchup" || token === "touch ups") return "touch_up";
  return "tattoo";
}

export function clampTattooHours(value: unknown) {
  const numeric = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(numeric)) return 1;
  return Math.min(6, Math.max(1, Math.round(numeric)));
}

export function resolvePiercingKind(value: unknown): PiercingKind {
  const token = normalizeToken(value);
  if (!token) return "ear";
  if (/\bear\b/.test(token) || /\blobe/.test(token)) return "ear";
  if (/\bnose\b/.test(token) || token.includes("nostril")) return "nose";
  if (token.includes("eyebrow") || /\bbrow\b/.test(token)) return "eyebrow";
  return "general";
}

export function resolveService(query: AvailabilityQuery): ResolvedService {
  const type = resolveServiceType(query.service_type);
  if (type === "touch_up") {
    return { type, name: TOUCH_UP.name, variationId: TOUCH_UP.id, durationMinutes: TOUCH_UP.durationMinutes, hours: null, piercingType: null, piercingFallback: false };
  }
  if (type === "consult") {
    return { type, name: CONSULT.name, variationId: CONSULT.id, durationMinutes: CONSULT.durationMinutes, hours: null, piercingType: null, piercingFallback: false };
  }
  if (type === "piercing") {
    const piercingType = resolvePiercingKind(query.piercing_type);
    const mapped = piercingType === "general" ? PIERCING_VARIATIONS.ear : PIERCING_VARIATIONS[piercingType];
    return {
      type,
      name: mapped.name,
      variationId: mapped.id,
      durationMinutes: mapped.durationMinutes,
      hours: null,
      piercingType,
      piercingFallback: piercingType === "general" || !normalizeToken(query.piercing_type),
    };
  }
  const hours = clampTattooHours(query.hours);
  const tattoo = TATTOO_VARIATIONS[hours];
  return { type: "tattoo", name: tattoo.name, variationId: tattoo.id, durationMinutes: tattoo.durationMinutes, hours, piercingType: null, piercingFallback: false };
}

function tzParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: STUDIO_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return map;
}

export function nyDateKey(date: Date) {
  const parts = tzParts(date);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function tzOffsetMs(date: Date) {
  const parts = tzParts(date);
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  return asUtc - date.getTime();
}

export function nyLocalToUtc(dateKey: string, hour = 0, minute = 0, second = 0) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const first = utcGuess - tzOffsetMs(new Date(utcGuess));
  return new Date(utcGuess - tzOffsetMs(new Date(first)));
}

export function addNyDays(dateKey: string, days: number) {
  return nyDateKey(new Date(nyLocalToUtc(dateKey, 12, 0, 0).getTime() + days * DAY_MS));
}

function nyWeekdayIndex(date: Date) {
  const weekday = tzParts(date).weekday;
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
}

function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function resolveRange(query: AvailabilityQuery): { range: AvailabilityRange; date: string | null } {
  const token = normalizeToken(query.range).replace(/ /g, "_");
  const date = isDateKey(query.date) ? query.date : null;
  if (token === "today" || token === "tomorrow" || token === "this_week" || token === "next" || token === "specific_date") {
    return { range: token, date };
  }
  if (date) return { range: "specific_date", date };
  return { range: "next", date: null };
}

function clampWindow(start: Date, end: Date) {
  const safeStart = start;
  let safeEnd = end;
  if (safeEnd.getTime() - safeStart.getTime() < MIN_WINDOW_MS) {
    safeEnd = new Date(safeStart.getTime() + MIN_WINDOW_MS);
  }
  if (safeEnd.getTime() - safeStart.getTime() > MAX_WINDOW_MS) {
    safeEnd = new Date(safeStart.getTime() + MAX_WINDOW_MS);
  }
  return { start: safeStart, end: safeEnd };
}

export function buildSearchWindow(query: AvailabilityQuery, now: Date): SearchWindow {
  const { range, date } = resolveRange(query);
  const todayKey = nyDateKey(now);
  let start = now;
  let spanDays = 7;
  let filterDate: string | null = null;
  let filterFrom: string | null = null;
  let filterTo: string | null = null;
  let includeNextDayIfEmpty = false;
  let outOfRange = false;

  if (range === "today" || (range === "specific_date" && date === todayKey)) {
    start = now;
    spanDays = 7;
    filterDate = todayKey;
    includeNextDayIfEmpty = true;
  } else if (range === "tomorrow") {
    const tomorrow = addNyDays(todayKey, 1);
    start = nyLocalToUtc(tomorrow);
    filterDate = tomorrow;
  } else if (range === "this_week") {
    start = now;
    spanDays = 7;
    filterFrom = todayKey;
    filterTo = addNyDays(todayKey, 6 - nyWeekdayIndex(now));
  } else if (range === "specific_date" && date) {
    if (date < todayKey) {
      start = now;
      spanDays = 7;
      filterDate = todayKey;
      includeNextDayIfEmpty = true;
    } else {
      start = nyLocalToUtc(date);
      spanDays = 7;
      filterDate = date;
      if (start.getTime() - now.getTime() > MAX_WINDOW_MS) outOfRange = true;
    }
  } else {
    start = now;
    spanDays = 14;
  }

  if (start.getTime() < now.getTime()) start = now;
  const window = clampWindow(start, new Date(start.getTime() + spanDays * DAY_MS));
  return {
    startAt: window.start.toISOString(),
    endAt: window.end.toISOString(),
    filterDate,
    filterFrom,
    filterTo,
    includeNextDayIfEmpty,
    outOfRange,
  };
}

function spokenDay(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: STUDIO_TIME_ZONE,
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

function spokenTime(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: STUDIO_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/[\u202f\u00a0]/g, " ");
}

function spokenEastern(date: Date) {
  return `${spokenDay(date)} at ${spokenTime(date)} Eastern`;
}

export function toAvailabilitySlot(startAt: string): AvailabilitySlot | null {
  const date = new Date(startAt);
  if (Number.isNaN(date.getTime())) return null;
  return {
    startAt: date.toISOString(),
    startAtEastern: spokenEastern(date),
    date: nyDateKey(date),
    time: spokenTime(date),
    weekday: spokenDay(date),
  };
}

function speakList(values: string[]) {
  if (values.length === 0) return "";
  if (values.length === 1) return values[0];
  if (values.length === 2) return `${values[0]} or ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, or ${values[values.length - 1]}`;
}

function groupSlots(slots: AvailabilitySlot[]) {
  const groups: { date: string; weekday: string; times: string[] }[] = [];
  for (const slot of slots) {
    const current = groups[groups.length - 1];
    if (!current || current.date !== slot.date) {
      groups.push({ date: slot.date, weekday: slot.weekday, times: [slot.time] });
    } else if (current.times.length < MAX_TIMES_PER_DAY && !current.times.includes(slot.time)) {
      current.times.push(slot.time);
    }
  }
  return groups;
}

function dayPhrase(group: { weekday: string; times: string[] }) {
  return `${group.weekday} at ${speakList(group.times)}`;
}

function servicePhrase(service: ResolvedService) {
  if (service.type === "tattoo") return `a ${service.hours} hour tattoo`;
  if (service.type === "touch_up") return "a touch up";
  if (service.type === "consult") return "a consultation";
  if (service.piercingFallback) return "an ear piercing, the default 15 minute piercing service";
  const article = /^[aeiou]/i.test(service.name) ? "an" : "a";
  return `${article} ${service.name.toLowerCase()}`;
}

function oneLine(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function filterSlotsForWindow(slots: AvailabilitySlot[], window: SearchWindow, now: Date) {
  const upcoming = slots.filter((slot) => new Date(slot.startAt).getTime() >= now.getTime() - 60_000);
  if (window.filterDate) {
    const matched = upcoming.filter((slot) => slot.date === window.filterDate);
    if (matched.length > 0 || !window.includeNextDayIfEmpty) {
      return { slots: matched, usedNextDayFallback: false };
    }
    const nextDate = upcoming.find((slot) => slot.date > window.filterDate!)?.date;
    if (!nextDate) return { slots: [], usedNextDayFallback: true };
    return {
      slots: upcoming.filter((slot) => slot.date === nextDate).slice(0, NEXT_DAY_FALLBACK_SLOTS),
      usedNextDayFallback: true,
    };
  }
  if (window.filterFrom && window.filterTo) {
    return {
      slots: upcoming.filter((slot) => slot.date >= window.filterFrom! && slot.date <= window.filterTo!),
      usedNextDayFallback: false,
    };
  }
  return { slots: upcoming, usedNextDayFallback: false };
}

export function formatSpokenAvailability(input: {
  service: ResolvedService;
  slots: AvailabilitySlot[];
  window: SearchWindow;
  usedNextDayFallback: boolean;
  range: AvailabilityRange;
}) {
  const subject = servicePhrase(input.service);
  if (input.window.outOfRange) {
    return oneLine(`I can only check Alex's live calendar for the next 32 days, so I cannot look up that date for ${subject}.`);
  }
  if (input.slots.length === 0) {
    if (input.range === "today" || input.window.includeNextDayIfEmpty) {
      return oneLine(`Nothing left open today for ${subject}, and I do not see another opening on Alex's calendar in the next week.`);
    }
    if (input.range === "tomorrow") {
      return oneLine(`I do not see any openings tomorrow for ${subject} on Alex's calendar.`);
    }
    if (input.range === "this_week") {
      return oneLine(`I do not see any openings left this week for ${subject} on Alex's calendar.`);
    }
    if (input.range === "specific_date") {
      return oneLine(`I do not see any openings that day for ${subject} on Alex's calendar.`);
    }
    return oneLine(`I do not see any openings for ${subject} on Alex's calendar in the next two weeks.`);
  }

  const groups = groupSlots(input.slots).slice(0, MAX_DAYS_SPOKEN);
  if (input.usedNextDayFallback) {
    const next = groups[0];
    return oneLine(`Nothing left open today, but the next opening is ${next.weekday} at ${speakList(next.times)} Eastern.`);
  }

  const spokenDays = groups.map(dayPhrase);
  const joined =
    spokenDays.length === 1
      ? spokenDays[0]
      : spokenDays.length === 2
        ? `${spokenDays[0]}; and ${spokenDays[1]}`
        : `${spokenDays.slice(0, -1).join("; ")}; and ${spokenDays[spokenDays.length - 1]}`;
  return oneLine(`Alex has openings for ${subject} on ${joined} Eastern.`);
}

export function buildSquareAvailabilityBody(input: { locationId: string; serviceVariationId: string; startAt: string; endAt: string }) {
  return {
    query: {
      filter: {
        start_at_range: {
          start_at: input.startAt,
          end_at: input.endAt,
        },
        location_id: input.locationId,
        segment_filters: [
          {
            service_variation_id: input.serviceVariationId,
            team_member_id_filter: {
              any: [ALEX_TEAM_MEMBER_ID],
            },
          },
        ],
      },
    },
  };
}

function slotsFromSquare(payload: SquareSearchPayload | null, now: Date) {
  const raw = Array.isArray(payload?.availabilities) ? payload.availabilities : [];
  return raw
    .flatMap((entry) => {
      if (typeof entry.start_at !== "string") return [];
      const teamMemberId = entry.appointment_segments?.[0]?.team_member_id;
      if (teamMemberId && teamMemberId !== ALEX_TEAM_MEMBER_ID) return [];
      const slot = toAvailabilitySlot(entry.start_at);
      return slot ? [slot] : [];
    })
    .filter((slot) => new Date(slot.startAt).getTime() >= now.getTime() - 60_000)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
}

async function searchSquareAvailability(input: {
  accessToken: string;
  locationId: string;
  environment: string | undefined;
  serviceVariationId: string;
  startAt: string;
  endAt: string;
  fetchImpl: typeof fetch;
}) {
  const response = await input.fetchImpl(`${squareAvailabilityOrigin(input.environment)}${SQUARE_AVAILABILITY_PATH}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
      "Square-Version": SQUARE_VERSION,
    },
    body: JSON.stringify(
      buildSquareAvailabilityBody({
        locationId: input.locationId,
        serviceVariationId: input.serviceVariationId,
        startAt: input.startAt,
        endAt: input.endAt,
      }),
    ),
  });
  const payload = (await response.json().catch(() => null)) as SquareSearchPayload | null;
  return { response, payload };
}

type LookupSuccess = {
  ok: true;
  service: ResolvedService;
  summary: string;
  slots: AvailabilitySlot[];
};

type LookupFailure = {
  ok: false;
  status: number;
  error: string;
  squareStatus?: number;
};

async function lookupAvailability(query: AvailabilityQuery, deps: AvailabilityDeps | undefined): Promise<LookupSuccess | LookupFailure> {
  const env = envOf(deps);
  const now = deps?.now ?? new Date();
  const fetchImpl = deps?.fetchImpl ?? fetch;
  const service = resolveService(query);
  const window = buildSearchWindow(query, now);
  const range = resolveRange(query).range;
  const accessToken = env.SQUARE_ACCESS_TOKEN;
  const locationId = env.SQUARE_LOCATION_ID || DEFAULT_SQUARE_LOCATION_ID;

  if (window.outOfRange) {
    return {
      ok: true,
      service,
      summary: formatSpokenAvailability({ service, slots: [], window, usedNextDayFallback: false, range }),
      slots: [],
    };
  }

  if (!accessToken) {
    console.error("Square availability search failed", { status: 0, reason: "missing_access_token" });
    return { ok: false, status: 503, error: "Square access token is not configured." };
  }

  let searched: { response: Response; payload: SquareSearchPayload | null };
  try {
    searched = await searchSquareAvailability({
      accessToken,
      locationId,
      environment: env.SQUARE_ENVIRONMENT,
      serviceVariationId: service.variationId,
      startAt: window.startAt,
      endAt: window.endAt,
      fetchImpl,
    });
  } catch {
    console.error("Square availability search failed", { status: 0, reason: "network" });
    return { ok: false, status: 502, error: "Square availability search could not be reached." };
  }

  if (!searched.response.ok) {
    console.error("Square availability search failed", { status: searched.response.status });
    const permission = searched.response.status === 401 || searched.response.status === 403;
    return {
      ok: false,
      status: 502,
      squareStatus: searched.response.status,
      error: permission
        ? `Square rejected the availability lookup (HTTP ${searched.response.status}). The access token may be missing APPOINTMENTS_READ.`
        : `Square availability search failed (HTTP ${searched.response.status}).`,
    };
  }

  const allSlots = slotsFromSquare(searched.payload, now);
  const filtered = filterSlotsForWindow(allSlots, window, now);
  return {
    ok: true,
    service,
    summary: formatSpokenAvailability({
      service,
      slots: filtered.slots,
      window,
      usedNextDayFallback: filtered.usedNextDayFallback,
      range,
    }),
    slots: filtered.slots,
  };
}

function publicService(service: ResolvedService) {
  return {
    type: service.type,
    name: service.name,
    variationId: service.variationId,
    durationMinutes: service.durationMinutes,
    hours: service.hours,
    piercingType: service.piercingType,
    piercingFallback: service.piercingFallback,
  };
}

export async function handleSquareAvailability(request: Request, deps?: AvailabilityDeps): Promise<Response> {
  const env = envOf(deps);
  const auth = authorizeVapiRequest(request, env.VAPI_TOOL_SECRET);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await request.json().catch(() => null)) as unknown;
  if (body === null || typeof body !== "object") {
    return Response.json({ error: "A JSON body is required." }, { status: 400 });
  }

  const toolCalls = extractVapiToolCalls(body);
  if (toolCalls) {
    const results = [];
    for (const call of toolCalls) {
      const lookup = await lookupAvailability(call.args, deps);
      results.push({
        toolCallId: call.id,
        result: lookup.ok ? lookup.summary : VAPI_CALENDAR_FALLBACK,
      });
    }
    return Response.json({ results });
  }

  const lookup = await lookupAvailability(parseArguments(body), deps);
  if (!lookup.ok) {
    return Response.json(
      { ok: false, error: lookup.error, squareStatus: lookup.squareStatus ?? null },
      { status: lookup.status },
    );
  }

  return Response.json({
    ok: true,
    service: publicService(lookup.service),
    summary: lookup.summary,
    slots: lookup.slots,
  });
}
