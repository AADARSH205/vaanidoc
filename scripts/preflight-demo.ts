/**
 * Judge-readiness preflight for a deployed demo.
 *
 *   npm run preflight                                  # checks the production URL
 *   npm run preflight -- https://vaanidoc-lac.vercel.app
 *   npm run preflight -- http://127.0.0.1:3000 --no-login
 *
 * Verifies the four things a 3-minute demo depends on:
 *   1. /api/health/gemini returns 200 with every model reachable.
 *   2. judgeLoginEnabled is true on the landing page.
 *   3. judgeLoginEnabled is true on /doctor/login.
 *   4. /api/doctor/judge-login is reachable and usable.
 *   5. /api/doctor/consultations/<id>/audio returns 401 when unauthenticated.
 *
 * Read-only apart from the judge-login probe, which returns a session response but
 * stores no cookie and changes no data. Pass --no-login to skip it (route is then
 * proven reachable with a GET, expecting 405).
 */
const DEFAULT_BASE_URL = "https://vaanidoc-lac.vercel.app";
const AUDIO_PROBE_ID = "00000000-0000-0000-0000-000000000000";
const HEALTH_TIMEOUT_MS = 30_000;
const PAGE_TIMEOUT_MS = 20_000;

type Status = "pass" | "fail" | "warn" | "skip";

interface CheckResult {
  name: string;
  status: Status;
  detail: string;
}

interface HealthModel {
  model: string;
  ok: boolean;
  httpStatus: number | null;
  latencyMs: number | null;
  error?: string;
}

interface HealthPayload {
  ok?: boolean;
  configured?: boolean;
  models?: HealthModel[];
  error?: string;
}

const rawArgs = process.argv.slice(2);
const skipLogin = rawArgs.includes("--no-login");
const positional = rawArgs.filter((arg) => !arg.startsWith("-"));
const baseUrl = (positional[0] || process.env.PREFLIGHT_BASE_URL || DEFAULT_BASE_URL).replace(
  /\/+$/,
  ""
);

const results: CheckResult[] = [];

function record(name: string, status: Status, detail: string): void {
  results.push({ name, status, detail });
}

/**
 * Next serializes server props into the RSC payload, where quotes are escaped
 * (`judgeLoginEnabled\":true`). Locate the key and read the nearest literal.
 */
function readJudgeFlag(html: string): boolean | null {
  const key = "judgeLoginEnabled";
  const index = html.indexOf(key);
  if (index === -1) return null;
  const window = html.slice(index, index + 80);
  const trueAt = window.indexOf("true");
  const falseAt = window.indexOf("false");
  if (trueAt === -1 && falseAt === -1) return null;
  if (trueAt !== -1 && (falseAt === -1 || trueAt < falseAt)) return true;
  return false;
}

async function getText(path: string, timeoutMs: number): Promise<{ res: Response; body: string }> {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { "cache-control": "no-cache" },
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await res.text().catch(() => "");
  return { res, body };
}

async function checkHealth(): Promise<void> {
  try {
    const { res, body } = await getText("/api/health/gemini", HEALTH_TIMEOUT_MS);
    let payload: HealthPayload = {};
    try {
      payload = JSON.parse(body) as HealthPayload;
    } catch {
      record(
        "Gemini healthcheck",
        "fail",
        `HTTP ${res.status} with a non-JSON body — the route is probably not deployed`
      );
      return;
    }

    if (res.status !== 200 || payload.ok !== true) {
      const failing = (payload.models ?? [])
        .filter((model) => !model.ok)
        .map((model) => `${model.model} (${model.error ?? model.httpStatus ?? "unknown"})`);
      const reason = failing.length
        ? `unreachable: ${failing.join(", ")}`
        : (payload.error ?? `HTTP ${res.status}, ok=${String(payload.ok)}`);
      record("Gemini healthcheck", "fail", reason);
      return;
    }

    const models = payload.models ?? [];
    const slowest = models.reduce((max, model) => Math.max(max, model.latencyMs ?? 0), 0);
    record(
      "Gemini healthcheck",
      "pass",
      `HTTP 200, ${models.length}/${models.length} models reachable, slowest ${slowest} ms`
    );
  } catch (err) {
    record("Gemini healthcheck", "fail", describeError(err));
  }
}

async function checkPage(
  label: string,
  path: string,
  affordance: string,
  name: string
): Promise<void> {
  try {
    const { res, body } = await getText(path, PAGE_TIMEOUT_MS);
    if (res.status !== 200) {
      record(name, "fail", `HTTP ${res.status} for ${path}`);
      return;
    }

    const flag = readJudgeFlag(body);
    if (flag === null) {
      record(name, "fail", `judgeLoginEnabled not found in ${path} — stale deployment?`);
      return;
    }
    if (!flag) {
      record(
        name,
        "fail",
        `judgeLoginEnabled is false — set ENABLE_JUDGE_LOGIN=true plus both judge credentials, then redeploy`
      );
      return;
    }

    const visible = body.includes(affordance);
    record(
      name,
      visible ? "pass" : "warn",
      visible
        ? `judgeLoginEnabled true; ${label} entry point rendered`
        : `judgeLoginEnabled true but "${affordance}" is missing from the HTML`
    );
  } catch (err) {
    record(name, "fail", describeError(err));
  }
}

async function checkJudgeEndpoint(): Promise<void> {
  if (skipLogin) {
    try {
      const { res } = await getText("/api/doctor/judge-login", PAGE_TIMEOUT_MS);
      if (res.status === 405 || res.status === 200) {
        record(
          "Judge login endpoint",
          "warn",
          `route mounted (GET ${res.status}); sign-in not exercised because --no-login was passed`
        );
      } else if (res.status === 404) {
        record("Judge login endpoint", "fail", "HTTP 404 — route not deployed");
      } else {
        record("Judge login endpoint", "warn", `GET returned ${res.status}; route exists`);
      }
    } catch (err) {
      record("Judge login endpoint", "fail", describeError(err));
    }
    return;
  }

  try {
    const res = await fetch(`${baseUrl}/api/doctor/judge-login`, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    const body = await res.text().catch(() => "");
    const error = safeError(body);

    if (res.status === 200) {
      record("Judge login endpoint", "pass", "HTTP 200 — signs in and returns the judge profile");
    } else if (res.status === 404) {
      record("Judge login endpoint", "fail", "HTTP 404 — route not deployed");
    } else if (res.status === 403) {
      record(
        "Judge login endpoint",
        "fail",
        `HTTP 403${error ? ` (${error})` : ""} — judge access disabled, or no doctor profile for the judge account. Run npm run seed:judge.`
      );
    } else if (res.status === 503) {
      record(
        "Judge login endpoint",
        "fail",
        `HTTP 503${error ? ` (${error})` : ""} — reachable, but the judge credentials are wrong or unconfigured`
      );
    } else if (res.status === 429) {
      record(
        "Judge login endpoint",
        "warn",
        "HTTP 429 — rate limited (10 attempts / 5 min); retry after the window"
      );
    } else {
      record("Judge login endpoint", "fail", `HTTP ${res.status}${error ? ` (${error})` : ""}`);
    }
  } catch (err) {
    record("Judge login endpoint", "fail", describeError(err));
  }
}

async function checkQueueIsolation(): Promise<void> {
  // After a judge signs in, the /doctor page should show only JDG- consultations
  // in judge-demo-clinic. Verify that every visible row has a synthetic/demo code.
  try {
    const { res, body } = await getText("/doctor", PAGE_TIMEOUT_MS);
    if (res.status !== 200) {
      record(
        "Queue isolation",
        "warn",
        `HTTP ${res.status} for /doctor; cannot verify queue. Judge may not be fully logged in.`
      );
      return;
    }

    // Extract consultation codes from the queue row code displays.
    // Each row has a <span className="font-mono-id">CODE</span> element.
    const codeRegex = /font-mono-id[^>]*>([^<&]+)</g;
    const codes: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = codeRegex.exec(body)) !== null) {
      const code = match[1].trim();
      if (code && code.length > 0) {
        codes.push(code);
      }
    }

    if (codes.length === 0) {
      record(
        "Queue isolation",
        "fail",
        "No consultation codes found in /doctor HTML — judge may not be logged in or queue is empty"
      );
      return;
    }

    // Verify every code is a judge synthetic code (JDG- prefix).
    // The seed creates exactly 6 JDG- consultations; any non-JDG- row means isolation failed.
    const nonJudge = codes.filter((code) => !code.startsWith("JDG-"));
    const isIsolated = nonJudge.length === 0 && codes.length > 0;

    if (isIsolated) {
      const label = codes.length === 1 ? "1 consultation" : `${codes.length} consultations`;
      record(
        "Queue isolation",
        "pass",
        `All ${label} codes are JDG- (judge-demo-clinic isolated)`
      );
    } else {
      const preview = nonJudge.slice(0, 3).join(", ");
      const extra = nonJudge.length > 3 ? ` and ${nonJudge.length - 3} more` : "";
      const detail = `${codes.length} visible code${codes.length === 1 ? "" : "s"} found; ${nonJudge.length} non-JDG-: ${preview}${extra}`;
      record(
        "Queue isolation",
        "fail",
        detail
      );
    }
  } catch (err) {
    record("Queue isolation", "fail", describeError(err));
  }
}

async function checkAudioRoute(): Promise<void> {
  try {
    const { res, body } = await getText(
      `/api/doctor/consultations/${AUDIO_PROBE_ID}/audio`,
      PAGE_TIMEOUT_MS
    );
    if (res.status === 401) {
      record("Audio route (unauthenticated)", "pass", "HTTP 401 as expected");
      return;
    }
    if (res.status === 404) {
      record(
        "Audio route (unauthenticated)",
        "fail",
        "HTTP 404 — route not deployed (a deployed route answers 401 before the id is read)"
      );
      return;
    }
    if (res.status >= 300 && res.status < 400) {
      record(
        "Audio route (unauthenticated)",
        "fail",
        `HTTP ${res.status} redirect — auth runs in middleware, not the documented 401 route contract`
      );
      return;
    }
    record(
      "Audio route (unauthenticated)",
      "fail",
      `HTTP ${res.status}${safeError(body) ? ` (${safeError(body)})` : ""} — expected 401`
    );
  } catch (err) {
    record("Audio route (unauthenticated)", "fail", describeError(err));
  }
}

function safeError(body: string): string | null {
  try {
    const parsed = JSON.parse(body) as { error?: unknown };
    return typeof parsed.error === "string" ? parsed.error : null;
  } catch {
    return null;
  }
}

function describeError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === "TimeoutError") return "request timed out";
    if (err.name === "AbortError") return "request aborted";
    return err.message;
  }
  return String(err);
}

function icon(status: Status): string {
  if (status === "pass") return "PASS";
  if (status === "fail") return "FAIL";
  if (status === "warn") return "WARN";
  return "SKIP";
}

async function main(): Promise<void> {
  console.log(`VaaniDoc demo preflight → ${baseUrl}`);
  console.log(skipLogin ? "Mode: --no-login (judge sign-in not exercised)\n" : "");

  await checkHealth();
  await checkPage("judge strip", "/", "Hackathon judges:", "Landing judge strip");
  await checkPage("1-click button", "/doctor/login", "1-click access", "Login judge button");
  await checkJudgeEndpoint();
  await checkQueueIsolation();
  await checkAudioRoute();

  const width = Math.max(...results.map((result) => result.name.length));
  for (const result of results) {
    console.log(`${icon(result.status).padEnd(4)}  ${result.name.padEnd(width)}  ${result.detail}`);
  }

  const failures = results.filter((result) => result.status === "fail");
  const warnings = results.filter((result) => result.status === "warn");
  console.log("");
  if (failures.length === 0) {
    console.log(
      `Judge-ready: YES${warnings.length ? ` (${warnings.length} warning${warnings.length === 1 ? "" : "s"})` : ""}`
    );
    process.exitCode = 0;
    return;
  }
  console.log(`Judge-ready: NO — ${failures.length} failing check${failures.length === 1 ? "" : "s"}`);
  process.exitCode = 1;
}

main().catch((err: unknown) => {
  console.error("Preflight crashed:", describeError(err));
  process.exitCode = 1;
});
