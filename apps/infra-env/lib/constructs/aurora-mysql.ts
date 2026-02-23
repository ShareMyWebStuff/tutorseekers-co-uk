import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  aws_ec2 as ec2,
  aws_rds as rds
} from "aws-cdk-lib";
import { Construct } from "constructs";

type AuroraMysqlProps = {
  appEnv: "dev" | "stg" | "prd";
  vpc: ec2.IVpc;
  dbSecurityGroup: ec2.ISecurityGroup;
};

function resolveAuroraMySqlVersion(): rds.AuroraMysqlEngineVersion {
  const explicitVersion = process.env.AURORA_MYSQL_ENGINE_VERSION?.trim();
  const explicitMajor = process.env.AURORA_MYSQL_MAJOR_VERSION?.trim() || "8.0";
  if (explicitVersion) {
    return rds.AuroraMysqlEngineVersion.of(explicitVersion, explicitMajor);
  }

  const versions = rds.AuroraMysqlEngineVersion as unknown as Record<string, rds.AuroraMysqlEngineVersion>;
  return (
    versions.VER_3_08_0 ??
    versions.VER_3_08_1 ??
    versions.VER_3_08_2 ??
    versions.VER_3_09_0 ??
    versions.VER_3_10_0 ??
    versions.VER_3_10_1 ??
    versions.VER_3_10_2 ??
    versions.VER_3_10_3 ??
    versions.VER_3_11_0 ??
    versions.VER_3_11_1 ??
    versions.VER_3_07_0 ??
    versions.VER_3_07_1 ??
    versions.VER_3_06_1 ??
    versions.VER_3_05_2 ??
    versions.VER_3_04_0
  );
}

export class AuroraMysql extends Construct {
  public readonly cluster: rds.DatabaseCluster;

  public constructor(scope: Construct, id: string, props: AuroraMysqlProps) {
    super(scope, id);

    const isProduction = props.appEnv === "prd";
    const backupRetention = isProduction ? Duration.days(14) : Duration.days(1);

    this.cluster = new rds.DatabaseCluster(this, "AuroraMysqlCluster", {
      engine: rds.DatabaseClusterEngine.auroraMysql({
        version: resolveAuroraMySqlVersion()
      }),
      credentials: rds.Credentials.fromGeneratedSecret("tutorseekers"),
      writer: rds.ClusterInstance.serverlessV2("writer"),
      serverlessV2MinCapacity: 0.5,
      serverlessV2MaxCapacity: isProduction ? 4 : 1,
      vpc: props.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      securityGroups: [props.dbSecurityGroup],
      storageEncrypted: true,
      backup: { retention: backupRetention },
      deletionProtection: isProduction,
      removalPolicy: isProduction ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY
    });

    new CfnOutput(this, "AuroraEndpoint", {
      value: this.cluster.clusterEndpoint.hostname
    });
    new CfnOutput(this, "AuroraSecretArn", {
      value: this.cluster.secret?.secretArn ?? "secret-not-created"
    });
  }
}
