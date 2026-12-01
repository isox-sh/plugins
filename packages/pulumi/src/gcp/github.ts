import * as gcp from '@pulumi/gcp'
import * as pulumi from '@pulumi/pulumi'

import { GCP_PROJECT_ID } from './config'
import { iamRoles } from './iam-roles'
import { ServiceAccountResource } from './resources/service-account.resource'

/**
 * Creates a GitHub identity provider within a Google Cloud Platform workload identity pool, allowing specific repositories to authenticate via a service account.
 *
 * @param {string[]} repos - GitHub repositories in `owner/repo` form that can authenticate through the pool.
 * @param {function(ServiceAccountResource): void} giveSaRoles - A callback function to assign additional roles to the created service account resource.
 * @return {Output<string>} The name of the created workload identity pool provider.
 */
export function createGithubIdentityProvider(
  repos: string[],
  giveSaRoles: (sa: ServiceAccountResource) => void
): pulumi.Output<string> {
  if (repos.length === 0) {
    throw new Error('Provide at least one GitHub repository in owner/repo form.')
  }

  const saGithubCi = new ServiceAccountResource(
    'github-ci',
    'Github',
    { protect: true })
    .addRole(iamRoles.iam.serviceAccountUser)
    .addRole(iamRoles.serviceusage.serviceUsageConsumer)

  giveSaRoles(saGithubCi)

  const githubPool = new gcp.iam.WorkloadIdentityPool('github-pool', {
    project: GCP_PROJECT_ID,
    displayName: 'Github Pool',
    workloadIdentityPoolId: 'github-pool'
  }, {
    protect: true
  })

  const githubPoolProvider = new gcp.iam.WorkloadIdentityPoolProvider('github-provider', {
    project: GCP_PROJECT_ID,
    displayName: 'Github Pool',
    workloadIdentityPoolId: githubPool.workloadIdentityPoolId,
    workloadIdentityPoolProviderId: 'github-provider',
    oidc: {
      issuerUri: 'https://token.actions.githubusercontent.com'
    },
    attributeCondition: `assertion.repository in ${JSON.stringify(repos)}`,
    attributeMapping: {
      'google.subject': 'assertion.sub',
      'attribute.aud': 'assertion.aud',
      'attribute.actor': 'assertion.actor',
      'attribute.repository': 'assertion.repository'
    }
  }, {
    protect: true
  })

  new gcp.serviceaccount.IAMBinding('workload-identity-user', {
    serviceAccountId: saGithubCi.id,
    role: 'roles/iam.workloadIdentityUser',
    members: repos.map((repo) => (
      pulumi.interpolate`principalSet://iam.googleapis.com/${githubPool.name}/attribute.repository/${repo}`
    ))
  }, {
    protect: true
  })

  return githubPoolProvider.name
}
