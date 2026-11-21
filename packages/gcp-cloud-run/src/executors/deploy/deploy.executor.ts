import { join, resolve } from 'node:path'

import { readJson, runProcess } from '@isox-sh/core'
import { booleanFlag, commandArgs, defineExecutor, flag } from '@isox-sh/plugin'

import { deploySource, resolveSource } from './source'

import type { ExecutorContext } from '@isox-sh/core'
import type { ContainerOptions, DeployOptions } from './options'

function listValue(values: string | string[] | undefined): string | undefined {
  if (!Array.isArray(values)) {
    return values
  }
  if (!values.length) {
    return undefined
  }
  if (values[0].startsWith('^') || values.some(value => value.includes(','))) {
    // A distinct final character prevents an overlap with the end of a value.
    let separator = '|!'
    while (values.some(value => value.includes(separator))) {
      separator = `|${separator}`
    }

    return `^${separator}^${values.join(separator)}`
  }

  return values.join(',')
}

function assignments(values: Record<string, string> | string[] | undefined): string | undefined {
  if (values === undefined || Array.isArray(values)) {
    return listValue(values)
  }

  return listValue(Object.entries(values).map(([key, value]) => `${key}=${value}`))
}

function volumeValue(value: string | undefined, key: 'name' | 'volume'): string | undefined {
  if (value === undefined || value.split(',', 1)[0].includes('=')) {
    return value
  }

  return `${key}=${value}`
}

function containerFlags(
  options: ContainerOptions,
  workspaceRoot: string,
  port?: DeployOptions['port'],
): string[] {
  const envVarsFile = options.envVarsFile && resolve(workspaceRoot, options.envVarsFile)
  return commandArgs(
    flag('container', options.container),
    flag('image', options.image),
    flag('args', listValue(options.args)),
    flag('command', listValue(options.command)),
    flag('cpu', options.cpu),
    flag('depends-on', listValue(options.dependsOn)),
    flag('memory', options.memory),
    flag('port', port),
    booleanFlag('use-http2', options.http2, { negatable: true }),
    booleanFlag('clear-env-vars', options.clearEnvVars),
    flag('env-vars-file', envVarsFile),
    flag('set-env-vars', assignments(options.envVars)),
    flag('set-secrets', assignments(options.secrets)),
    flag('add-volume-mount', volumeValue(options.volumeMount, 'volume')),
  )
}

async function versionTag(context: ExecutorContext): Promise<string> {
  const manifest = await readJson<{ version?: string }>('package.json', context)
  if (typeof manifest?.version !== 'string' || !manifest.version.trim()) {
    throw new Error('Cloud Run tagWithVersion requires a version in the project package.json.')
  }

  const version = manifest.version.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+$/, '')

  return `v${version}`
}

export default defineExecutor<DeployOptions>({
  schema: join(__dirname, 'deploy.schema.json'),
  async execute(options, context) {
    if (context.signal?.aborted) {
      return { success: false }
    }

    const name = options.name ?? context.projectName
    if (options.name === undefined && (name.length > 49 || !/^[a-z](?:[a-z0-9-]*[a-z0-9])?$/.test(name))) {
      throw new Error('Specify a Cloud Run name with at most 49 lowercase letters, numbers, and hyphens.')
    }

    // JSON Schema cannot compare the names of different containers.
    const sidecars = options.sidecars ?? []
    const containers = [options.container, ...sidecars.map(sidecar => sidecar.container)]
    if (new Set(containers).size !== containers.length) {
      throw new Error('Each Cloud Run container must have a unique name.')
    }

    const source = resolveSource(options, context)
    const dockerFile = options.dockerFile && resolve(context.workspaceRoot, options.dockerFile)
    if (dockerFile && (!source || source.startsWith('gs://'))) {
      throw new Error('Cloud Run dockerFile requires a local source directory.')
    }

    const tag = options.tagWithVersion ? await versionTag(context) : options.tag
    const serviceFlags = commandArgs(
      'run',
      'deploy',
      name,
      `--project=${options.project}`,
      `--region=${options.region}`,
      '--quiet',
      booleanFlag('allow-unauthenticated', options.allowUnauthenticated, { negatable: true }),
      flag('concurrency', options.concurrency),
      flag('min-instances', options.minInstances),
      flag('max-instances', options.maxInstances),
      flag('timeout', options.timeout),
      booleanFlag('no-traffic', options.noTraffic),
      flag('tag', tag),
      flag('revision-suffix', options.revisionSuffix),
      flag('add-cloudsql-instances', options.cloudSqlInstance),
      flag('service-account', options.serviceAccount),
      booleanFlag('cpu-boost', options.cpuBoost, { negatable: true }),
      flag('ingress', options.ingress),
      flag('execution-environment', options.executionEnvironment),
      flag('vpc-connector', options.vpcConnector),
      flag('vpc-egress', options.vpcEgress),
      flag('add-volume', volumeValue(options.volumeName, 'name')),
      booleanFlag('clear-labels', options.clearLabels),
      flag('labels', assignments(options.labels)),
    )

    const primaryFlags = containerFlags(options, context.workspaceRoot, options.port)
    const sidecarFlags = sidecars.flatMap(sidecar => containerFlags(sidecar, context.workspaceRoot))
    const deployArgs = (sourcePath: string | undefined) => commandArgs(
      ...serviceFlags,
      ...primaryFlags,
      flag('source', sourcePath),
      ...sidecarFlags,
    )

    if (options.dryRun) {
      const args = deployArgs(source).map(arg => arg.replace(/^(--set-(?:env-vars|secrets)=).*/s, '$1[redacted]'))
      context.logger.info(`gcloud ${JSON.stringify(args)}`)

      return { success: true }
    }

    const run = (sourcePath: string | undefined) => runProcess('gcloud', deployArgs(sourcePath), {
      cwd: context.workspaceRoot,
      signal: context.signal,
      output: 'pipe',
    })

    return source === undefined ? run(undefined) : deploySource(source, dockerFile, run)
  }
})
