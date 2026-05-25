import {
  Duration,
  RemovalPolicy,
  aws_ec2 as ec2,
  aws_ecs as ecs,
  aws_elasticloadbalancingv2 as elbv2,
  aws_logs as logs,
  aws_secretsmanager as secretsmanager
} from "aws-cdk-lib";
import { Construct } from "constructs";

type SoketiEcsServiceProps = {
  appEnv: "dev" | "stg" | "prd";
  vpc: ec2.IVpc;
  cluster: ecs.ICluster;
  listener: elbv2.IApplicationListener;
  loadBalancerSecurityGroup: ec2.ISecurityGroup;
  realtimeDomain: string;
  appId: string;
  appKey: string;
  appSecret: secretsmanager.ISecret;
  containerImage?: string;
  usePrivateSubnets: boolean;
};

export class SoketiEcsService extends Construct {
  public readonly endpointUrl: string;
  public readonly service: ecs.FargateService;
  public readonly targetGroup: elbv2.ApplicationTargetGroup;
  public readonly appSecret: secretsmanager.ISecret;

  public constructor(scope: Construct, id: string, props: SoketiEcsServiceProps) {
    super(scope, id);

    this.endpointUrl = `wss://${props.realtimeDomain}`;

    this.appSecret = props.appSecret;

    const taskDefinition = new ecs.FargateTaskDefinition(this, "TaskDefinition", {
      cpu: 256,
      memoryLimitMiB: 512
    });

    const container = taskDefinition.addContainer("SoketiContainer", {
      image: ecs.ContainerImage.fromRegistry(
        props.containerImage ?? "quay.io/soketi/soketi:1.6-16-alpine"
      ),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: "soketi",
        logGroup: new logs.LogGroup(this, "LogGroup", {
          logGroupName: `/ecs/tutorseekers/${props.appEnv}/soketi`,
          retention: logs.RetentionDays.ONE_MONTH,
          removalPolicy: props.appEnv === "prd" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY
        })
      }),
      environment: {
        SOKETI_DEBUG: "false",
        SOKETI_PORT: "6001",
        SOKETI_DEFAULT_APP_ID: props.appId,
        SOKETI_DEFAULT_APP_KEY: props.appKey
      },
      secrets: {
        SOKETI_DEFAULT_APP_SECRET: ecs.Secret.fromSecretsManager(props.appSecret, "appSecret")
      },
      healthCheck: {
        command: ["CMD-SHELL", "wget -qO- http://127.0.0.1:6001/ >/dev/null 2>&1 || exit 1"],
        interval: Duration.seconds(30),
        timeout: Duration.seconds(5),
        retries: 3,
        startPeriod: Duration.seconds(30)
      }
    });

    container.addPortMappings({
      containerPort: 6001,
      protocol: ecs.Protocol.TCP
    });

    const securityGroup = new ec2.SecurityGroup(this, "SecurityGroup", {
      vpc: props.vpc,
      description: "soketi ECS task security group",
      allowAllOutbound: true
    });
    securityGroup.addIngressRule(
      props.loadBalancerSecurityGroup,
      ec2.Port.tcp(6001),
      "Allow ALB to reach soketi"
    );

    this.service = new ecs.FargateService(this, "Service", {
      cluster: props.cluster,
      taskDefinition,
      desiredCount: 1,
      minHealthyPercent: 100,
      maxHealthyPercent: 200,
      assignPublicIp: !props.usePrivateSubnets,
      securityGroups: [securityGroup],
      vpcSubnets: {
        subnetType: props.usePrivateSubnets
          ? ec2.SubnetType.PRIVATE_ISOLATED
          : ec2.SubnetType.PUBLIC
      }
    });

    this.targetGroup = new elbv2.ApplicationTargetGroup(this, "TargetGroup", {
      vpc: props.vpc,
      targetType: elbv2.TargetType.IP,
      protocol: elbv2.ApplicationProtocol.HTTP,
      port: 6001,
      healthCheck: {
        path: "/",
        healthyHttpCodes: "200-499",
        interval: Duration.seconds(30),
        timeout: Duration.seconds(5)
      }
    });

    this.service.attachToApplicationTargetGroup(this.targetGroup);

    props.listener.addTargetGroups("RealtimeHostRule", {
      priority: 20,
      conditions: [elbv2.ListenerCondition.hostHeaders([props.realtimeDomain])],
      targetGroups: [this.targetGroup]
    });
  }
}
