import assert from "node:assert/strict";
import test from "node:test";
import {
  ALEX_TEAM_MEMBER_ID,
  DEFAULT_SQUARE_LOCATION_ID,
  VAPI_CALENDAR_FALLBACK,
  buildSearchWindow,
  buildSquareAvailabilityBody,
  extractVapiToolCalls,
  handleSquareAvailability,
  nyDateKey,
  nyLocalToUtc,
  resolveService,
  squareAvailabilityOrigin,
  toAvailabilitySlot,
} from "../lib/square/availability.ts";

const NOW = new Date("2026-12-20T18:00:00.000Z"); // Sunday 1:00 PM Eastern

function jsonRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://www.illustratedalex.com/api/vapi/square-availability", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("tattoo hours default to 1 and clamp to 1-6 with the matching Square variation", () => {
  assert.equal(resolveService({}).variationId, "WBRBWPWGJ3C3EX6RYWQ6QBYG");
  assert.equal(resolveService({ hours: "nope" }).hours, 1);
  assert.equal(resolveService({ hours: 0 }).hours, 1);
  assert.equal(resolveService({ hours: 9 }).variationId, "7S323HVVO5AX3PBV4MZROJ5W");
  assert.equal(resolveService({ hours: 2 }).variationId, "5MVG75PEWCWDJ55JM5NE45DV");
  assert.equal(resolveService({ hours: 3 }).durationMinutes, 180);
  assert.equal(resolveService({ service_type: "touch_up" }).variationId, "TJALHDGGL3X7IKBSQUX5S3Y4");
  assert.equal(resolveService({ service_type: "consultation" }).variationId, "WNGHHMEOIXKRIFBKFG2GGJ7P");
});

test("piercing types map to ear, nose, or eyebrow and otherwise fall back to ear", () => {
  assert.equal(resolveService({ service_type: "piercing" }).variationId, "2MK33DNBWBR3DDDFOVFYT2U7");
  assert.equal(resolveService({ service_type: "piercing", piercing_type: "nose" }).variationId, "OZLN7M6HN47UJZIEEEHLBGAV");
  assert.equal(resolveService({ service_type: "piercing", piercing_type: "eyebrow" }).variationId, "QLXNA2VJHXFRSIFLR4J2D4YD");
  const septum = resolveService({ service_type: "piercing", piercing_type: "septum" });
  assert.equal(septum.variationId, "2MK33DNBWBR3DDDFOVFYT2U7");
  assert.equal(septum.piercingFallback, true);
});

test("Square search windows stay inside the 24 hour to 32 day rule", () => {
  for (const range of ["today", "tomorrow", "this_week", "next"] as const) {
    const window = buildSearchWindow({ range }, NOW);
    const span = new Date(window.endAt).getTime() - new Date(window.startAt).getTime();
    assert.equal(span >= 24 * 60 * 60 * 1000, true, range);
    assert.equal(span <= 32 * 24 * 60 * 60 * 1000, true, range);
  }
  const next = buildSearchWindow({ range: "next" }, NOW);
  assert.equal(new Date(next.endAt).getTime() - new Date(next.startAt).getTime(), 14 * 24 * 60 * 60 * 1000);
  const specific = buildSearchWindow({ range: "specific_date", date: "2026-12-23" }, NOW);
  assert.equal(specific.startAt, nyLocalToUtc("2026-12-23").toISOString());
  assert.equal(specific.filterDate, "2026-12-23");
});

test("UTC Square timestamps convert to America/New_York speech", () => {
  const slot = toAvailabilitySlot("2026-12-23T17:00:00Z");
  assert.ok(slot);
  assert.equal(slot.date, "2026-12-23");
  assert.equal(slot.time, "12:00 PM");
  assert.equal(slot.startAtEastern, "Wednesday, December 23 at 12:00 PM Eastern");
  assert.equal(nyDateKey(NOW), "2026-12-20");
});

test("availability search always filters to Alex and never another team member", () => {
  const body = buildSquareAvailabilityBody({
    locationId: DEFAULT_SQUARE_LOCATION_ID,
    serviceVariationId: "WBRBWPWGJ3C3EX6RYWQ6QBYG",
    startAt: "2026-12-20T18:00:00.000Z",
    endAt: "2026-12-27T18:00:00.000Z",
  });
  assert.deepEqual(body.query.filter.segment_filters[0]?.team_member_id_filter.any, [ALEX_TEAM_MEMBER_ID]);
  assert.equal(JSON.stringify(body).includes("Chi"), false);
  assert.equal(squareAvailabilityOrigin("sandbox"), "https://connect.squareupsandbox.com");
  assert.equal(squareAvailabilityOrigin("production"), "https://connect.squareup.com");
  assert.equal(squareAvailabilityOrigin(undefined), "https://connect.squareup.com");
});

test("Vapi tool calls accept both list shapes and stringified arguments", () => {
  const fromList = extractVapiToolCalls({
    message: {
      toolCallList: [{ id: "call_1", arguments: { service_type: "tattoo", hours: 2 } }],
    },
  });
  assert.deepEqual(fromList, [{ id: "call_1", args: { service_type: "tattoo", hours: 2, piercing_type: undefined, range: undefined, date: undefined } }]);

  const fromWrapped = extractVapiToolCalls({
    message: {
      toolWithToolCallList: [
        {
          toolCall: {
            id: "call_2",
            function: { arguments: JSON.stringify({ service_type: "piercing", piercing_type: "nose", range: "today" }) },
          },
        },
      ],
    },
  });
  assert.equal(fromWrapped?.[0]?.id, "call_2");
  assert.equal(fromWrapped?.[0]?.args.piercing_type, "nose");
});

test("missing Vapi secret returns 500 and a wrong header returns 401", async () => {
  const missing = await handleSquareAvailability(jsonRequest({ range: "next" }), {
    now: NOW,
    env: { SQUARE_ACCESS_TOKEN: "token" },
  });
  assert.equal(missing.status, 500);
  assert.deepEqual(await missing.json(), { error: "Availability lookup is not configured." });

  const denied = await handleSquareAvailability(jsonRequest({ range: "next" }, { authorization: "Bearer wrong" }), {
    now: NOW,
    env: { VAPI_TOOL_SECRET: "correct-secret", SQUARE_ACCESS_TOKEN: "token" },
  });
  assert.equal(denied.status, 401);
});

test("direct JSON lookup returns Eastern slots and never writes a booking", async () => {
  const calls: { url: string; body: unknown }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body ?? "{}")) });
    return Response.json({
      availabilities: [
        {
          start_at: "2026-12-23T17:00:00Z",
          appointment_segments: [{ team_member_id: ALEX_TEAM_MEMBER_ID }],
        },
        {
          start_at: "2026-12-23T17:30:00Z",
          appointment_segments: [{ team_member_id: ALEX_TEAM_MEMBER_ID }],
        },
        {
          start_at: "2026-12-23T18:00:00Z",
          appointment_segments: [{ team_member_id: "OTHER_MEMBER" }],
        },
      ],
    });
  };

  const response = await handleSquareAvailability(
    jsonRequest({ service_type: "tattoo", hours: 1, range: "next" }, { "x-vapi-secret": "correct-secret" }),
    {
      now: NOW,
      fetchImpl,
      env: {
        VAPI_TOOL_SECRET: "correct-secret",
        SQUARE_ACCESS_TOKEN: "square-token",
        SQUARE_ENVIRONMENT: "production",
        SQUARE_LOCATION_ID: DEFAULT_SQUARE_LOCATION_ID,
      },
    },
  );

  assert.equal(response.status, 200);
  const payload = (await response.json()) as { ok: boolean; summary: string; slots: { time: string }[]; service: { variationId: string } };
  assert.equal(payload.ok, true);
  assert.equal(payload.service.variationId, "WBRBWPWGJ3C3EX6RYWQ6QBYG");
  assert.deepEqual(
    payload.slots.map((slot) => slot.time),
    ["12:00 PM", "12:30 PM"],
  );
  assert.equal(payload.summary.includes("\n"), false);
  assert.match(payload.summary, /Wednesday, December 23 at 12:00 PM or 12:30 PM Eastern/);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, "https://connect.squareup.com/v2/bookings/availability/search");
  assert.equal(JSON.stringify(calls[0]?.body).includes(ALEX_TEAM_MEMBER_ID), true);
  assert.equal(calls[0]?.url.includes("/v2/bookings") && !calls[0]?.url.endsWith("/availability/search"), false);
});

test("today with no remaining slots offers the next open day's first times", async () => {
  const fetchImpl: typeof fetch = async () =>
    Response.json({
      availabilities: [
        { start_at: "2026-12-23T17:00:00Z", appointment_segments: [{ team_member_id: ALEX_TEAM_MEMBER_ID }] },
        { start_at: "2026-12-23T17:30:00Z", appointment_segments: [{ team_member_id: ALEX_TEAM_MEMBER_ID }] },
        { start_at: "2026-12-23T18:00:00Z", appointment_segments: [{ team_member_id: ALEX_TEAM_MEMBER_ID }] },
        { start_at: "2026-12-23T18:30:00Z", appointment_segments: [{ team_member_id: ALEX_TEAM_MEMBER_ID }] },
      ],
    });

  const response = await handleSquareAvailability(
    jsonRequest(
      {
        message: {
          toolCallList: [{ id: "tool_today", arguments: { range: "today", service_type: "tattoo" } }],
        },
      },
      { authorization: "Bearer correct-secret" },
    ),
    {
      now: NOW,
      fetchImpl,
      env: { VAPI_TOOL_SECRET: "correct-secret", SQUARE_ACCESS_TOKEN: "square-token", SQUARE_ENVIRONMENT: "production" },
    },
  );

  assert.equal(response.status, 200);
  const payload = (await response.json()) as { results: { toolCallId: string; result: string }[] };
  assert.equal(payload.results[0]?.toolCallId, "tool_today");
  assert.equal(payload.results[0]?.result.includes("\n"), false);
  assert.equal(
    payload.results[0]?.result,
    "Nothing left open today, but the next opening is Wednesday, December 23 at 12:00 PM, 12:30 PM, or 1:00 PM Eastern.",
  );
});

test("Square 401 becomes a clear direct error and a spoken Vapi fallback", async () => {
  const fetchImpl: typeof fetch = async () => new Response(JSON.stringify({ errors: [{ code: "UNAUTHORIZED" }] }), { status: 401 });
  const env = { VAPI_TOOL_SECRET: "correct-secret", SQUARE_ACCESS_TOKEN: "square-token", SQUARE_ENVIRONMENT: "production" };

  const direct = await handleSquareAvailability(jsonRequest({ range: "next" }, { authorization: "Bearer correct-secret" }), {
    now: NOW,
    fetchImpl,
    env,
  });
  assert.equal(direct.status, 502);
  const directBody = (await direct.json()) as { ok: boolean; error: string; squareStatus: number };
  assert.equal(directBody.ok, false);
  assert.equal(directBody.squareStatus, 401);
  assert.match(directBody.error, /APPOINTMENTS_READ/);

  const vapi = await handleSquareAvailability(
    jsonRequest({ message: { toolCallList: [{ id: "tool_fail", arguments: {} }] } }, { authorization: "Bearer correct-secret" }),
    { now: NOW, fetchImpl, env },
  );
  assert.equal(vapi.status, 200);
  assert.deepEqual(await vapi.json(), { results: [{ toolCallId: "tool_fail", result: VAPI_CALENDAR_FALLBACK }] });
});
