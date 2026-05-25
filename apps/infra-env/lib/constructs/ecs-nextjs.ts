import {
  Duration,
  aws_certificatemanager as acm,
  aws_ec2 as ec2,
  aws_ecr as ecr,
  aws_ecs as ecs,
  aws_ecs_patterns as ecsPatterns,
  aws_iam as iam,
  aws_logs as logs,
  aws_secretsmanager as secretsmanager
} from "aws-cdk-lib";
import { Construct } from "constructs";

import { domainForEnvironment } from "../config/domains";

type NextJsEcsProps = {
  appEnv: "dev" | "stg" | "prd";
  vpc: ec2.IVpc;
  repository: ecr.IRepository;
  imageTag: string;
  regionalCertificateArn: string;
  logGroup: logs.ILogGroup;
  bucketNames: {
    public: string;
    trainingVideos: string;
    sensitive: string;
    privateDocs: string;
    dataImports: string;
  };
  sensitiveKmsArn: string;
  database?: {
    endpointHostname: string;
    endpointPort: number;
    secretArn: string;
  };
  realtime?: {
    appId: string;
    appKey: string;
    appSecret: secretsmanager.ISecret;
    host: string;
    port: number;
    scheme: "https" | "http";
  };
  publicMediaBaseUrl?: string;
};

function allowBucketPrefix(
  role: iam.IRole,
  bucketName: string,
  prefix: string,
  actions: string[]
): void {
  role.addToPrincipalPolicy(
    new iam.PolicyStatement({
      actions,
      resources: [`arn:aws:s3:::${bucketName}/${prefix}*`]
    })
  );
}

function allowBucketList(role: iam.IRole, bucketName: string): void {
  role.addToPrincipalPolicy(
    new iam.PolicyStatement({
      actions: ["s3:ListBucket"],
      resources: [`arn:aws:s3:::${bucketName}`]
    })
  );
}

export class NextJsEcsService extends Construct {
  public readonly service: ecsPatterns.ApplicationLoadBalancedFargateService;

  public constructor(scope: Construct, id: string, props: NextJsEcsProps) {
    super(scope, id);

    const appDomain = domainForEnvironment(props.appEnv);
    const authBaseUrl = process.env.BETTER_AUTH_URL || `https://${appDomain}`;
    const dbSecretArn = props.database?.secretArn || process.env.DB_SECRET_ARN;
    const dbHost = props.database?.endpointHostname || process.env.DB_HOST;
    const dbPort = String(props.database?.endpointPort || process.env.DB_PORT || "3306");
    const dbName = process.env.DB_DATABASE || process.env.DB_NAME || "tutorseekers";
    const dbSecret = dbSecretArn
      ? secretsmanager.Secret.fromSecretCompleteArn(this, "DatabaseSecret", dbSecretArn)
      : undefined;
    const containerSecrets: Record<string, ecs.Secret> = {};
    if (dbSecret) {
      containerSecrets.DB_USER = ecs.Secret.fromSecretsManager(dbSecret, "username");
      containerSecrets.DB_PASSWORD = ecs.Secret.fromSecretsManager(dbSecret, "password");
      if (!dbHost) {
        containerSecrets.DB_HOST = ecs.Secret.fromSecretsManager(dbSecret, "host");
      }
      if (!process.env.DB_PORT && !props.database?.endpointPort) {
        containerSecrets.DB_PORT = ecs.Secret.fromSecretsManager(dbSecret, "port");
      }
    }

    const environment: Record<string, string> = {
      NODE_ENV: "production",
      APP_ENV: props.appEnv,
      AWS_REGION: "eu-west-2",
      PORT: "3000",
      HOSTNAME: "0.0.0.0",
      BUCKET_ENV: props.appEnv,
      EMAIL_PROVIDER: process.env.EMAIL_PROVIDER || "ses",
      EMAIL_FROM: process.env.EMAIL_FROM || "support@tutorseekers.co.uk",
      SES_FROM: process.env.SES_FROM || "support@tutorseekers.co.uk",
      BETTER_AUTH_URL: authBaseUrl,
      BETTER_AUTH_SECRET:
        process.env.BETTER_AUTH_SECRET ||
        "change-me-please-set-better-auth-secret-min-32",
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "not-configured",
      GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "not-configured",
      BEDROCK_PROFILE_MODERATION_ENABLED:
        process.env.BEDROCK_PROFILE_MODERATION_ENABLED || "false",
      BEDROCK_PROFILE_MODERATION_MODEL_ID:
        process.env.BEDROCK_PROFILE_MODERATION_MODEL_ID || "",
      BEDROCK_PROFILE_MODERATION_REGION:
        process.env.BEDROCK_PROFILE_MODERATION_REGION || "eu-west-2",
      DB_PORT: dbPort,
      DB_DATABASE: dbName,
      DB_NAME: dbName,
      PUBLIC_MEDIA_BASE_URL: props.publicMediaBaseUrl || process.env.PUBLIC_MEDIA_BASE_URL || ""
    };

    if (props.realtime) {
      environment.PUSHER_APP_ID = props.realtime.appId;
      environment.PUSHER_APP_KEY = props.realtime.appKey;
      environment.PUSHER_KEY = props.realtime.appKey;
      environment.PUSHER_HOST = props.realtime.host;
      environment.PUSHER_PORT = String(props.realtime.port);
      environment.PUSHER_SCHEME = props.realtime.scheme;
      environment.PUSHER_CLUSTER = process.env.PUSHER_CLUSTER || "mt1";
      environment.NEXT_PUBLIC_PUSHER_APP_KEY = props.realtime.appKey;
      environment.NEXT_PUBLIC_PUSHER_HOST = props.realtime.host;
      environment.NEXT_PUBLIC_PUSHER_PORT = String(props.realtime.port);
      environment.NEXT_PUBLIC_PUSHER_SCHEME = props.realtime.scheme;
      environment.NEXT_PUBLIC_PUSHER_CLUSTER = process.env.PUSHER_CLUSTER || "mt1";
      environment.NEXT_PUBLIC_PUSHER_FORCE_TLS =
        props.realtime.scheme === "https" ? "true" : "false";
      containerSecrets.PUSHER_APP_SECRET = ecs.Secret.fromSecretsManager(
        props.realtime.appSecret,
        "appSecret"
      );
    }

    if (dbHost) {
      environment.DB_HOST = dbHost;
    }
    if (dbSecretArn) {
      environment.DB_SECRET_ARN = dbSecretArn;
    }
    if (!dbSecret) {
      if (process.env.DB_USER) {
        environment.DB_USER = process.env.DB_USER;
      }
      if (process.env.DB_PASSWORD) {
        environment.DB_PASSWORD = process.env.DB_PASSWORD;
      }
    }

    const cluster = new ecs.Cluster(this, "Cluster", {
      vpc: props.vpc
    });

    const certificate = acm.Certificate.fromCertificateArn(
      this,
      "RegionalAlbCertificate",
      props.regionalCertificateArn
    );

    this.service = new ecsPatterns.ApplicationLoadBalancedFargateService(this, "Service", {
      cluster,
      cpu: 512,
      memoryLimitMiB: 1024,
      desiredCount: 1,
      minHealthyPercent: 100,
      maxHealthyPercent: 200,
      publicLoadBalancer: true,
      certificate,
      redirectHTTP: true,
      taskSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      assignPublicIp: false,
      taskImageOptions: {
        image: ecs.ContainerImage.fromEcrRepository(props.repository, props.imageTag),
        containerPort: 3000,
        logDriver: ecs.LogDrivers.awsLogs({
          streamPrefix: "web",
          logGroup: props.logGroup
        }),
        environment,
        secrets: Object.keys(containerSecrets).length > 0 ? containerSecrets : undefined
      }
    });
    this.service.targetGroup.configureHealthCheck({
      path: "/api/health",
      healthyHttpCodes: "200",
      interval: Duration.seconds(30)
    });

    const scaling = this.service.service.autoScaleTaskCount({
      minCapacity: 1,
      maxCapacity: 3
    });
    scaling.scaleOnCpuUtilization("CpuScaling", {
      targetUtilizationPercent: 60
    });

    const role = this.service.taskDefinition.taskRole;
    if (dbSecret && this.service.taskDefinition.executionRole) {
      dbSecret.grantRead(this.service.taskDefinition.executionRole);
    }

    allowBucketList(role, props.bucketNames.public);
    allowBucketList(role, props.bucketNames.trainingVideos);
    allowBucketList(role, props.bucketNames.sensitive);
    allowBucketList(role, props.bucketNames.privateDocs);
    allowBucketList(role, props.bucketNames.dataImports);

    allowBucketPrefix(role, props.bucketNames.public, "uploads/", ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]);
    allowBucketPrefix(role, props.bucketNames.public, "processed/", ["s3:GetObject", "s3:PutObject"]);
    allowBucketPrefix(role, props.bucketNames.trainingVideos, "uploads/", ["s3:PutObject", "s3:DeleteObject"]);
    allowBucketPrefix(role, props.bucketNames.trainingVideos, "processed/", ["s3:GetObject", "s3:PutObject"]);
    allowBucketPrefix(role, props.bucketNames.privateDocs, "receipts/", ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]);
    allowBucketPrefix(role, props.bucketNames.dataImports, "raw/", ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]);
    allowBucketPrefix(role, props.bucketNames.sensitive, "uploads/", ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]);
    allowBucketPrefix(role, props.bucketNames.sensitive, "processed/", ["s3:GetObject", "s3:PutObject"]);

    role.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:Converse", "bedrock:InvokeModel"],
        resources: ["*"]
      })
    );

    role.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: ["kms:Decrypt", "kms:Encrypt", "kms:GenerateDataKey"],
        resources: [props.sensitiveKmsArn]
      })
    );
  }
}
