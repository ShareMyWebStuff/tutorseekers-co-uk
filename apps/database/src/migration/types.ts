export const DEPLOY_TYPES = ["procedures", "tables", "views"] as const;

export type DeployType = (typeof DEPLOY_TYPES)[number];
export type DeployStatus = "S" | "F";

export type DeployEntry = {
  deployId: number;
  type: DeployType;
  group: string;
  name: string;
  action: string;
  uninstallFlag: string;
  installFlag: string;
  rollbackAction: string;
  shouldInstall: boolean;
  lineNumber: number;
  rawLine: string;
};

export type MigrationSqlPaths = {
  installPath: string;
  uninstallPath: string;
  installRelativePath: string;
  uninstallRelativePath: string;
};

export type DeployRecord = {
  appliedOrder: number | null;
  deployId: number;
  type: string;
  group: string;
  name: string;
  action: string;
  status: DeployStatus;
  startedAt: Date | string;
  finishedAt: Date | string | null;
  errorMessage: string | null;
  installPath: string;
  uninstallPath: string;
};

export type SaveDeployRecordInput = {
  deployId: number;
  type: DeployType;
  group: string;
  name: string;
  action: string;
  status: DeployStatus;
  startedAt: Date;
  finishedAt: Date;
  errorMessage: string | null;
  installPath: string;
  uninstallPath: string;
};
