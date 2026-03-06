import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

import { execute, query } from "@acme/db";

import { toErrorMessage } from "../logger.js";

const ROUTINE_KINDS = new Set(["PROCEDURE", "FUNCTION", "TRIGGER", "EVENT"]);
const CONTROL_END_KEYWORDS = new Set(["IF", "LOOP", "CASE", "REPEAT", "WHILE"]);

function isWordCharacter(value: string): boolean {
  return /[A-Za-z0-9_]/.test(value);
}

export function quoteIdentifier(identifier: string): string {
  return `\`${identifier.replace(/`/g, "``")}\``;
}

export function splitSqlStatements(contents: string): string[] {
  const input = contents.replace(/^\uFEFF/, "");
  const statements: string[] = [];

  let statementBuffer = "";
  let tokenBuffer = "";
  let previousToken = "";
  let routineDefinition = false;
  let routineBeginDepth = 0;
  let routineCaseDepth = 0;
  let pendingRoutineEnd = false;

  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  const resolvePendingRoutineEnd = (nextToken: string | null): void => {
    if (!pendingRoutineEnd) {
      return;
    }

    if (nextToken === "CASE") {
      if (routineCaseDepth > 0) {
        routineCaseDepth -= 1;
      }
      pendingRoutineEnd = false;
      return;
    }

    if (!nextToken || !CONTROL_END_KEYWORDS.has(nextToken)) {
      if (routineCaseDepth > 0) {
        routineCaseDepth -= 1;
        pendingRoutineEnd = false;
        return;
      }

      if (routineBeginDepth > 0) {
        routineBeginDepth -= 1;
      }
    }

    pendingRoutineEnd = false;
  };

  const flushToken = (): void => {
    if (tokenBuffer.length === 0) {
      return;
    }

    const token = tokenBuffer.toUpperCase();
    resolvePendingRoutineEnd(token);

    if (previousToken === "CREATE" && ROUTINE_KINDS.has(token)) {
      routineDefinition = true;
      routineBeginDepth = 0;
      routineCaseDepth = 0;
    }

    if (routineDefinition) {
      if (token === "BEGIN") {
        routineBeginDepth += 1;
      } else if (token === "CASE") {
        routineCaseDepth += 1;
      } else if (token === "END") {
        pendingRoutineEnd = true;
      }
    }

    previousToken = token;
    tokenBuffer = "";
  };

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index] ?? "";
    const nextCharacter = input[index + 1] ?? "";
    const nextTwoCharacter = input[index + 2] ?? "";

    if (inLineComment) {
      statementBuffer += character;
      if (character === "\n") {
        inLineComment = false;
      }
      continue;
    }

    if (inBlockComment) {
      statementBuffer += character;
      if (character === "*" && nextCharacter === "/") {
        statementBuffer += "/";
        index += 1;
        inBlockComment = false;
      }
      continue;
    }

    if (inSingleQuote) {
      statementBuffer += character;
      if (character === "'" && nextCharacter === "'") {
        statementBuffer += nextCharacter;
        index += 1;
        continue;
      }

      if (character === "'" && input[index - 1] !== "\\") {
        inSingleQuote = false;
      }
      continue;
    }

    if (inDoubleQuote) {
      statementBuffer += character;
      if (character === "\"" && nextCharacter === "\"") {
        statementBuffer += nextCharacter;
        index += 1;
        continue;
      }

      if (character === "\"" && input[index - 1] !== "\\") {
        inDoubleQuote = false;
      }
      continue;
    }

    if (inBacktick) {
      statementBuffer += character;
      if (character === "`" && nextCharacter === "`") {
        statementBuffer += nextCharacter;
        index += 1;
        continue;
      }

      if (character === "`") {
        inBacktick = false;
      }
      continue;
    }

    if (
      character === "-" &&
      nextCharacter === "-" &&
      (nextTwoCharacter === "" || /\s/.test(nextTwoCharacter))
    ) {
      flushToken();
      inLineComment = true;
      statementBuffer += "--";
      index += 1;
      continue;
    }

    if (character === "#") {
      flushToken();
      inLineComment = true;
      statementBuffer += character;
      continue;
    }

    if (character === "/" && nextCharacter === "*") {
      flushToken();
      inBlockComment = true;
      statementBuffer += "/*";
      index += 1;
      continue;
    }

    if (character === "'") {
      flushToken();
      inSingleQuote = true;
      statementBuffer += character;
      continue;
    }

    if (character === "\"") {
      flushToken();
      inDoubleQuote = true;
      statementBuffer += character;
      continue;
    }

    if (character === "`") {
      flushToken();
      inBacktick = true;
      statementBuffer += character;
      continue;
    }

    if (isWordCharacter(character)) {
      tokenBuffer += character;
    } else {
      flushToken();
    }

    if (character === ";") {
      resolvePendingRoutineEnd(null);
    }

    if (character === ";" && (!routineDefinition || routineBeginDepth === 0)) {
      const statement = statementBuffer.trim();
      if (statement.length > 0) {
        statements.push(statement);
      }

      statementBuffer = "";
      tokenBuffer = "";
      previousToken = "";

      if (routineDefinition && routineBeginDepth === 0) {
        routineDefinition = false;
      }
      continue;
    }

    statementBuffer += character;
  }

  flushToken();
  resolvePendingRoutineEnd(null);

  const trailingStatement = statementBuffer.trim();
  if (trailingStatement.length > 0) {
    statements.push(trailingStatement);
  }

  return statements;
}

export async function runSqlFile(filePath: string): Promise<number> {
  if (!existsSync(filePath)) {
    throw new Error(`[database] SQL file not found: ${filePath}`);
  }

  const fileContents = await readFile(filePath, "utf8");
  const statements = splitSqlStatements(fileContents).filter(
    (statement) => statement.trim().length > 0
  );

  for (let index = 0; index < statements.length; index += 1) {
    const statement = statements[index] ?? "";

    try {
      await execute(statement);
    } catch (error) {
      const errorMessage = toErrorMessage(error).toLowerCase();
      const unsupportedPreparedStatement =
        errorMessage.includes("prepared statement protocol") ||
        errorMessage.includes("this command is not supported in the prepared statement protocol");

      if (unsupportedPreparedStatement) {
        try {
          await query(statement);
          continue;
        } catch (fallbackError) {
          const statementPreview = statement.replace(/\s+/g, " ").trim().slice(0, 200);
          throw new Error(
            `[database] SQL execution failed in "${filePath}" at statement ${
              index + 1
            }/${statements.length}: ${toErrorMessage(
              fallbackError
            )}. Statement preview: ${statementPreview}`
          );
        }
      }

      const statementPreview = statement.replace(/\s+/g, " ").trim().slice(0, 200);
      throw new Error(
        `[database] SQL execution failed in "${filePath}" at statement ${
          index + 1
        }/${statements.length}: ${toErrorMessage(error)}. Statement preview: ${statementPreview}`
      );
    }
  }

  return statements.length;
}
