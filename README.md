<div align="center">
  <img src="./.github/assets/banner.svg" alt="Isox Banner" width="100%" />

  <br />
  <p><b>Deployment, infrastructure, and React Email plugins for Isox.</b></p>

</div>

## Packages

| Package | Workflow |
| --- | --- |
| [@isox-sh/gcp-cloud-run](packages/gcp-cloud-run) | Build and serve TypeScript services, and deploy Cloud Run services and jobs |
| [@isox-sh/gcp-functions](packages/gcp-functions) | Build standalone TypeScript function packages, serve them locally, and deploy to Cloud Functions |
| [@isox-sh/gcp-storage](packages/gcp-storage) | Upload build output to Cloud Storage |
| [@isox-sh/pulumi](packages/pulumi) | Set up and manage Pulumi projects and stacks |
| [@isox-sh/react-email](packages/react-email) | Scaffold, preview, and export React Email templates |
| [@isox-sh/vercel](packages/vercel) | Build and deploy prebuilt Vercel projects |

Each package README shows how to install the plugin, configure its targets in
`project.json`, and run them with Isox.

## Migrate existing Google Cloud targets

After installing version 0.1.0-alpha.1 or later of the Google Cloud plugins you use,
save a migration plan such as `cloud-targets.json`.

```json
{
  "migrations": [
    { "package": "@isox-sh/gcp-cloud-run", "name": "use-cloud-run-targets", "version": "0.1.0-alpha.1" },
    { "package": "@isox-sh/gcp-functions", "name": "use-functions-build", "version": "0.1.0-alpha.1" }
  ]
}
```

Include the entry for each plugin you have installed. Run
`npx isox migrate --run-migrations cloud-targets.json` at the workspace root.
The Cloud Run migration applies to projects with a Cloud Run deploy or deploy-job
target. The Functions migration applies to projects with a Functions deploy or
serve target. The migrations update compatible executors and preserve their cache
settings. Builds with `{projectRoot}/dist` as their sole output opt into caching
when they have no cache setting.

For a migrated Cloud Functions build, set `main` and `outputPath` for deployment
packaging.
[Cloud Functions build configuration](packages/gcp-functions/README.md#build-an-existing-function)

## Build from source

Use Node.js 24 or 26+ and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm build
```

The build writes installable packages to `dist/packages/<name>`. For example,
build and pack React Email with these commands.

```sh
pnpm exec isox build react-email
npm pack ./dist/packages/react-email --pack-destination dist
```

Use [Isox's documentation](https://isox.sh/docs/introduction) to set up a consumer
workspace.

The pull-request and release workflows detect pnpm from `package.json` and run
the published Isox CLI. They use the `alpha` dist-tag by default. Set the
repository variable `ISOX_VERSION` to pin the CLI to an exact version.

A release dry run previews the version and changelog. Configure npm trusted
publishing for this repository’s `release.yml` before publishing.

The plugin workflows were adapted from [nx-extend](https://github.com/TriPSs/nx-extend).
