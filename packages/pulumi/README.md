# @isox-sh/pulumi

Run [Pulumi](https://www.pulumi.com/) from an Isox workspace. Install the Pulumi
CLI on `PATH` and add the plugin to the workspace root.

```sh
pnpm add -D @isox-sh/pulumi
pnpm exec isox init @isox-sh/pulumi infrastructure --provider=aws
```

Use `aws`, `azure`, or `gcp` for the provider, or omit the flag for the generic
TypeScript template. The initializer generates the Pulumi project and registers
all five Isox targets. In the generated directory, install the template
dependencies with `pulumi install`, log in to your selected backend, and create
or select a stack.

```sh
pnpm exec isox preview infrastructure --stack=staging
pnpm exec isox up infrastructure --stack=staging
pnpm exec isox refresh infrastructure --stack=staging --yes
pnpm exec isox import infrastructure --stack=staging \
  --target=aws:s3/bucket:Bucket --name=assets --id=existing-assets-bucket
pnpm exec isox config infrastructure --stack=staging --action=set \
  --name=aws:region --value=eu-west-1
```

For an existing Pulumi project, add targets to its `project.json`. Use
`@isox-sh/pulumi:preview` and the other executor names from the table. Every
executor uses the project directory by default. Set the `root` option to a
workspace-relative path when `Pulumi.yaml` is elsewhere.

| Executor | Options in addition to `root` and `stack` |
| --- | --- |
| `up` | `yes`, `skipPreview`, `suppressOutputs`, `json`, `debug` |
| `preview` | `expectNoChanges` |
| `refresh` | `yes`, `skipPreview` |
| `import` | Required `target` (resource type token), `name`, and `id`. Optional `parent` (URN or `name=URN`) and `yes`. |
| `config` | `action` defaults to `list` and also accepts `get`, `set`, `remove`, or `rm`. Use `name` to select a key and `path` for a nested key. Set takes `value` and optionally `secret`. List supports `showSecrets`. |

Set a secret interactively by passing `--action=set --name=my-key --secret` and
entering the value when Pulumi prompts.

Use JSON overrides to preserve empty or numeric-looking strings, such as
`--options='{"action":"set","name":"example","value":"0001"}'`.
