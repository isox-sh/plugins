# @isox-sh/gcp-functions

Build, run, and deploy Gen 2 Node.js functions with Isox. Deployment requires an
authenticated Google Cloud CLI.

```sh
npm install -D @isox-sh/gcp-functions
npx isox init @isox-sh/gcp-functions apps/hello --region=us-central1 --project=my-gcp-project
npm install --prefix apps/hello
npx isox serve hello
```

If the new function is a workspace package, install dependencies from the
workspace root. The generated HTTP function listens on port 8080 by default.
Use the `port` option for each project and
`isox run-many --target serve --projects hello,other --parallel 2` to run local
functions together.

## Targets

| Executor | Options |
| --- | --- |
| `gcp-functions:build` | Compiles with `js:tsc` and generates a deployment manifest by default. Set `tsConfig` to use a different build config. |
| `gcp-functions:serve` | Set `port`, `source`, `entryPoint`, or `signatureType` as needed. The handler and trigger default to the deploy target's settings. |
| `gcp-functions:deploy` | Set `region` and optionally `project` and `source`. The function name defaults to the Isox project name. |

The initializer uses the workspace's `tsconfig.base.json` and creates it when
missing. The project gets a `tsconfig.json` for editors and an emitting
`tsconfig.build.json`. The build compiles `src/index.ts` into `dist/index.js`
inside the function project and adds a `package.json` with its runtime
dependencies. Run `npx isox build hello` to build independently of serve or deploy.
Use the compiler’s `assets` option to copy additional files into the deployment directory.

Use relative imports for modules within the function and installable packages
for shared libraries. When `source` is omitted, both `serve` and `deploy` use the
build target's `options.outputPath` or its single declared output directory.

Existing functions with a direct `js:tsc` build can keep using it. To switch
to `gcp-functions:build`, keep your build config and output declarations. The
executor defaults to the project’s `tsconfig.build.json`. Set `tsConfig` for
a different config. For an existing `src/main.ts`, set `main` in the project’s
`package.json` to its emitted path, for example `./dist/main.js`.

## Deploy

The generated deploy target runs the build first. Run it with
`npx isox deploy hello`. Use `allowUnauthenticated: true` to allow public HTTP
invocation, or `false` to require authentication. If you omit it, Google Cloud
leaves the service's invocation permissions in place.

The default runtime is `nodejs24`. Set `runtime: "nodejs26"` in your deploy
target or pass `--runtime=nodejs26` when scaffolding to opt into the Node.js 26
preview. The plugin uses `gcloud beta functions deploy` for that runtime.
[Google Cloud runtime support](https://docs.cloud.google.com/functions/docs/runtime-support)

Migrate any Gen 1 function and remove its `gen` option before using these targets.
The executor supports `memory`, `minInstances`, `maxInstances`, `timeout`
in seconds, `cpu`, and `concurrency`. Set `maxInstances: 0` to clear the limit
and specify `memory` when setting `cpu`.

Use `trigger: "topic"` or `"bucket"` with `triggerValue` for Pub/Sub and
Cloud Storage. For a legacy event, set `trigger: "resource"`, `triggerEvent`,
and `triggerValue`. For Eventarc, use `trigger: "event"` and set
`triggerEventFilters` with a `type` entry and any filters required for the
chosen event.

```json
{
  "executor": "@isox-sh/gcp-functions:deploy",
  "dependsOn": ["build"],
  "options": {
    "functionName": "process-message",
    "entryPoint": "handleMessage",
    "region": "us-central1",
    "project": "my-gcp-project",
    "trigger": "topic",
    "triggerValue": "incoming-messages",
    "envVars": { "NODE_ENV": "production" },
    "secrets": { "API_KEY": "message-api-key:latest" }
  }
}
```

Use `envVarsFile` for a workspace-relative YAML file in place of `envVars`.
Set the runtime identity and networking with `serviceAccount`, `vpcConnector`,
`ingressSettings`, and `egressSettings`. `cloudSqlInstance` attaches
an instance to the underlying Cloud Run service after deployment.
