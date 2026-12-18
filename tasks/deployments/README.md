# Preview deploy records

`yarn deploy:preview <preview-branch>` writes one file here per deploy, and the file is committed in
the pull request being previewed. Never write or edit one by hand.

Each file is the record the deployment serves at `/deploy-record.json`, plus the deployment id,
URL, alias, environment and timestamp Wrangler reports, and the result of checking the deployed
files and security headers against the build. A file is named by when Cloudflare deployed it, then
the preview branch and the commit, so the names sort by time:

    2026-12-10T08-09-23-142Z-contact-csp-fb9e9ef.json

One file per deploy means two pull requests that both deploy a preview never change the same file,
so their records never clash. Records from before this change are the lines of
`tasks/deployments.jsonl`; a branch made before it still adds its line there until it brings in
`main`. To read every record:

    cat tasks/deployments.jsonl tasks/deployments/*.json
