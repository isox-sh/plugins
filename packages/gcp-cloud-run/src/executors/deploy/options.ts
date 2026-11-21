type Assignments = Record<string, string> | string[]

export interface ContainerOptions {
  container?: string
  image?: string
  args?: string | string[]
  command?: string | string[]
  cpu?: string | number
  dependsOn?: string[]
  memory?: string
  http2?: boolean
  clearEnvVars?: boolean
  envVarsFile?: string
  envVars?: Record<string, string>
  secrets?: Assignments
  volumeMount?: string
}

export interface SidecarOptions extends ContainerOptions {
  container: string
  image: string
}

export interface DeployOptions extends ContainerOptions {
  project: string
  region: string
  name?: string
  source?: string
  buildTarget?: string
  dockerFile?: string
  allowUnauthenticated?: boolean
  concurrency?: number | 'default'
  minInstances?: number | 'default'
  maxInstances?: number | 'default'
  timeout?: number | string
  noTraffic?: boolean
  tag?: string
  tagWithVersion?: boolean
  revisionSuffix?: string
  cloudSqlInstance?: string
  serviceAccount?: string
  cpuBoost?: boolean
  ingress?: 'all' | 'internal' | 'internal-and-cloud-load-balancing'
  executionEnvironment?: 'gen1' | 'gen2'
  vpcConnector?: string
  vpcEgress?: 'all-traffic' | 'private-ranges-only'
  volumeName?: string
  port?: number | 'default'
  labels?: Assignments
  clearLabels?: boolean
  sidecars?: SidecarOptions[]
  dryRun?: boolean
}
