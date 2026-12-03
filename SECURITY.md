# Security Policy

## Scope & Trust Boundaries

`modootoday/datalab-extension-autopilot` is an **opt-in local automation builder**, physically separated from the browser relay connector (`modootoday/datalab-extension-mcp`).

- **No credential storage**: Neither this builder nor its generated workspace stores Naver cookies (`NID_AUT`, `NID_SES`), passwords, or OAuth secrets inside Git-tracked files.
- **Draft-only guarantee**: Generated runtime rules, hooks, and MCP guards permanently deny automated blog publishing, post deletion, automated comments/likes/neighbor actions, SNS public uploads, ad spending, and Google Drive deletion/public sharing.
- **Explicit consent**: No local files, packages, AI client configs, or OS schedulers are created without user confirmation (`Confirm 1/2/3`), `.bak` backups, and `PAUSED` default schedules.
- **Fail-closed minimal core skeleton (`v0.2.0+`)**: Starter workspaces receive a minimal core guard/hook/MCP skeleton (`templates/datalab-blog-autopilot/`) that fails closed (`exit 2`, `deny`) on unbuilt `dist/` or corrupt JSON/stdin. Running `--upgrade-safe` preserves user configs and extensions without ever weakening permanent denials or `denyInlineNetworkScripts: true`.
- **Zero hidden root hooks**: Root install manifests contain no `hooks`, `env`, or `autoApprove` directives.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities, prompt-injection bypasses, or accidental credential exposure.

1. Use GitHub's **Private Vulnerability Reporting** ("Report a vulnerability" in the Security tab) for `modootoday/datalab-extension-autopilot`.
2. Include reproduction steps, affected version/commit, target OS and AI host, and expected vs actual behavior.
3. Maintainers acknowledge reports within 72 hours and coordinate fixes through patched SemVer releases.
