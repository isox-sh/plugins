<div align="center">
  <img src="./.github/assets/banner.svg" alt="Isox Banner" width="100%" />

  <br />
  <p><b>Deployment, infrastructure, and React Email plugins for Isox.</b></p>

</div>

## Packages

| Package | Workflow |
| --- | --- |
| [@isox-sh/gcp-cloud-run](packages/gcp-cloud-run) | Deploy Cloud Run services and jobs from an image or source |
| [@isox-sh/gcp-functions](packages/gcp-functions) | Scaffold, build, serve, and deploy Node.js functions |
| [@isox-sh/gcp-storage](packages/gcp-storage) | Upload build output to Cloud Storage |
| [@isox-sh/pulumi](packages/pulumi) | Set up and manage Pulumi projects and stacks |
| [@isox-sh/react-email](packages/react-email) | Scaffold, preview, and export React Email templates |
| [@isox-sh/vercel](packages/vercel) | Build and deploy prebuilt Vercel projects |

Each package README shows how to install the plugin, configure its targets in
`project.json`, and run them with Isox.

## Build from source

Use Node.js 24 or 26+ and the pnpm version pinned in `package.json`. The
published CLI, TypeScript, E2E, and release tools use matching alpha versions.
Until the SDK and its core executor schema hook ship in an alpha, pnpm uses
local tarballs for `@isox-sh/plugin` and `@isox-sh/core`. Run `pnpm bootstrap`
in an Isox checkout with those changes, then pack the outputs from this
workspace.

```sh
mkdir -p .isox-sdk
npm pack /path/to/isox/dist/core /path/to/isox/dist/plugin --pack-destination .isox-sdk --ignore-scripts
pnpm install --frozen-lockfile
pnpm build
```

After packing a different SDK build, use `pnpm install --no-frozen-lockfile`
to refresh the tarball checksums in the lockfile.

The build writes installable packages to `dist/packages/<name>`. For example,
build and pack React Email with these commands.

```sh
pnpm exec isox build react-email
npm pack ./dist/packages/react-email --pack-destination dist
```

To try a plugin tarball in another workspace, use pnpm overrides there to
resolve `@isox-sh/core` and `@isox-sh/plugin` to the same local tarballs.

Use [Isox's documentation](https://isox.sh/docs/introduction) to set up a consumer
workspace.

The pull-request and release workflows detect pnpm from `package.json` and run
the published Isox CLI. They use the `alpha` dist-tag by default. Set the
repository variable `ISOX_VERSION` to pin the CLI to an exact version.

Fresh CI installs need a published SDK, the core release with executor schema
support, and a lockfile that resolves both from npm.

A release dry run previews the version and changelog. Configure npm trusted
publishing for this repository’s `release.yml` before publishing.

The plugin workflows were adapted from [nx-extend](https://github.com/TriPSs/nx-extend).
