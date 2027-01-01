import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import * as AWS from "@alchemy.run/aws";
import * as Alchemy from "alchemy";
import { Stage } from "alchemy/Stage";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";

const domain = "design.put.io";
const tags = { Project: "putio-design", Repo: "putdotio/putio-design", ManagedBy: "Alchemy" };

export default Alchemy.Stack(
  "putio-design",
  {
    providers: AWS.providers(),
    state: AWS.state({ backend: "s3", name: "putio-frontend" }),
  },
  Effect.gen(function* () {
    const stage = yield* Stage;
    if (stage !== "production") {
      return yield* Effect.die(`putio-design only deploys the production stage, not ${stage}.`);
    }

    const hostedZoneId = yield* Config.NonEmptyString("AWS_ROUTE53_ZONE_ID");
    const cert = yield* Config.NonEmptyString("AWS_WILDCARD_CERT_ARN");
    const bucketName = yield* Config.NonEmptyString("AWS_DESIGN_BUCKET_NAME");
    const sourceSha = yield* Config.String("GITHUB_SHA").pipe(Config.withDefault("local"));

    const site = yield* AWS.Website.StaticSite("Site", {
      path: ".",
      build: {
        command: "node scripts/build-site.ts",
        output: ".site",
        env: { DESIGN_SOURCE_SHA: sourceSha },
      },
      bucketName,
      spa: true,
      assets: {
        fileOptions: [
          { files: nonHtmlFiles(), cacheControl: "public,max-age=300,s-maxage=31536000" },
        ],
      },
      invalidation: { paths: "all", wait: true },
      domain: { name: domain, cert, hostedZoneId },
      tags,
    });

    return { url: site.url };
  }),
);

function nonHtmlFiles() {
  return readdirSync("system", { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.endsWith(".html"))
    .map((entry) => relative("system", join(entry.parentPath, entry.name)));
}
