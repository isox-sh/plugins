import { copyFile, cp, lstat, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { requireDirectory, resolveTarget } from '@isox-sh/plugin'

import type { ExecutorContext, ExecutorResult } from '@isox-sh/core'
import type { DeployOptions } from './options'

function buildOutput(buildTarget: string, context: ExecutorContext): string {
  const { options, outputs } = resolveTarget(buildTarget, context)
  if (typeof options.outputPath === 'string' && options.outputPath.trim()) {
    return options.outputPath
  }

  if (outputs.length !== 1) {
    throw new Error(`Cloud Run build target "${buildTarget}" needs an outputPath or exactly one declared output directory. Configure source to select a directory explicitly.`)
  }

  return outputs[0]
}

export function resolveSource(options: DeployOptions, context: ExecutorContext): string | undefined {
  if (options.image) {
    return undefined
  }

  const source = options.source ?? buildOutput(options.buildTarget ?? 'build', context)

  return source.startsWith('gs://') ? source : resolve(context.workspaceRoot, source)
}

export async function deploySource(
  source: string,
  dockerFile: string | undefined,
  deploy: (source: string) => Promise<ExecutorResult>,
): Promise<ExecutorResult> {
  if (source.startsWith('gs://')) {
    return deploy(source)
  }

  await requireDirectory(source, 'Cloud Run source')

  if (dockerFile === undefined || dockerFile === join(source, 'Dockerfile')) {
    return deploy(source)
  }

  const temporary = await mkdtemp(join(tmpdir(), 'isox-cloud-run-'))
  try {
    const stagedSource = join(temporary, 'source')
    await cp(await realpath(source), stagedSource, { recursive: true, verbatimSymlinks: true })
    if (!(await lstat(stagedSource)).isDirectory()) {
      throw new Error('Cloud Run source changed while it was being staged.')
    }

    const stagedDockerfile = join(stagedSource, 'Dockerfile')
    await rm(stagedDockerfile, { force: true })
    await copyFile(dockerFile, stagedDockerfile)

    return await deploy(stagedSource)
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
}
