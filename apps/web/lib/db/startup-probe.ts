import "server-only";

import { query } from "@acme/db";

type ProbeStatus = "idle" | "running" | "ok" | "failed";

type ProbeState = {
  status: ProbeStatus;
  checkedAt?: string;
  code?: string;
  message?: string;
};

let probeStarted = false;
let probeState: ProbeState = {
  status: "idle"
};

function getDbConnectionMetadata(): { host: string; port: string; database: string } {
  return {
    host: process.env.DB_HOST?.trim() || "<missing>",
    port: process.env.DB_PORT?.trim() || "3306",
    database: process.env.DB_DATABASE?.trim() || process.env.DB_NAME?.trim() || "<missing>"
  };
}

function normalizeError(error: unknown): { code?: string; message: string } {
  if (error instanceof Error) {
    const withCode = error as Error & { code?: string };
    return {
      code: withCode.code,
      message: error.message
    };
  }

  return { message: String(error) };
}

function runProbeOnce(): void {
  if (probeStarted) {
    return;
  }

  probeStarted = true;
  probeState = { status: "running" };

  const { host, port, database } = getDbConnectionMetadata();

  void (async () => {
    try {
      await query("SELECT 1 AS db_ok");
      probeState = {
        status: "ok",
        checkedAt: new Date().toISOString()
      };
      console.info(`[startup-db-check] OK host=${host} port=${port} database=${database}`);
    } catch (error) {
      const { code, message } = normalizeError(error);
      probeState = {
        status: "failed",
        checkedAt: new Date().toISOString(),
        code,
        message
      };
      console.error(
        `[startup-db-check] FAILED host=${host} port=${port} database=${database} code=${
          code || "UNKNOWN"
        } message=${message}`
      );
    }
  })();
}

export function triggerStartupDbConnectivityProbe(): ProbeState {
  runProbeOnce();
  return probeState;
}

