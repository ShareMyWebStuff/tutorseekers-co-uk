import {
  Duration,
  aws_certificatemanager as acm,
  aws_ec2 as ec2,
  aws_ecr as ecr,
  aws_ecs as ecs,
  aws_ecs_patterns as ecsPatterns,
  aws_iam as iam,
  aws_logs as logs
} from "aws-cdk-lib";
import { Construct } from "constructs";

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
      loadBalancerName: `tutorseekers-${props.appEnv}-alb`,
      taskImageOptions: {
        image: ecs.ContainerImage.fromEcrRepository(props.repository, props.imageTag),
        containerPort: 3000,
        logDriver: ecs.LogDrivers.awsLogs({
          streamPrefix: "web",
          logGroup: props.logGroup
        }),
        environment: {
          NODE_ENV: "production",
          APP_ENV: props.appEnv,
          AWS_REGION: "eu-west-2",
          PORT: "3000",
          HOSTNAME: "0.0.0.0"
        }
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
        actions: ["kms:Decrypt", "kms:Encrypt", "kms:GenerateDataKey"],
        resources: [props.sensitiveKmsArn]
      })
    );
  }
}
