const LOG_PREFIX = "[database]";

function format(level: "INFO" | "WARN" | "ERROR" | "OK", message: string): string {
  return `${LOG_PREFIX} ${level}: ${message}`;
}

export function logInfo(message: string): void {
  console.log(format("INFO", message));
}

export function logWarn(message: string): void {
  console.warn(format("WARN", message));
}

export function logError(message: string): void {
  console.error(format("ERROR", message));
}

export function logSuccess(message: string): void {
  console.log(format("OK", message));
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return "Unknown error";
  }
}

export function truncateErrorMessage(message: string, maxLength = 4096): string {
  if (message.length <= maxLength) {
    return message;
  }

  return `${message.slice(0, maxLength - 3)}...`;
}
