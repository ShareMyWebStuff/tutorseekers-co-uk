import type { DbRow, QueryParam } from "@acme/db";

export type SeedMode =
  | "default"
  | "static"
  | "subjects"
  | "languages"
  | "dummy"
  | "knowledge-centre"
  | "geo"
  | "all"
  | "test-users"
  | "admin";
export type SeedTarget = "local" | "aws";
export type SeedUploadMode = "local_copy" | "local_infile" | "s3";

export type SeedDb = {
  query: <T extends DbRow = DbRow>(sql: string, params?: QueryParam[]) => Promise<T[]>;
  execute: (sql: string, params?: QueryParam[]) => Promise<unknown>;
};

export type SeedConfig = {
  target: SeedTarget;
  uploadMode: SeedUploadMode;
  localUploadDir: string | null;
  useLocalInfile: boolean;
  forceInsertMode: boolean;
  s3Region: string | null;
  s3BucketName: string | null;
  s3Prefix: string;
  dataRoot: string;
  geoDataDir: string;
};

export type CsvLoadOptions = {
  sourceFilePath: string;
  uploadTargetPath: string;
  tableName: string;
  replace?: boolean;
  fieldsTerminatedBy?: string;
  enclosedBy?: string;
  linesTerminatedBy?: string;
  charset?: string;
  copyFile?: boolean;
  strictExistsOnly?: boolean;
  ignoreLines?: number;
  columns?: string[];
  nullIfEmptyColumns?: string[];
  setAssignments?: string[];
  insertColumns?: string[];
  insertFallbackBuilder?: (csvRow: string[]) => {
    expressions: string[];
    params: QueryParam[];
  };
};
