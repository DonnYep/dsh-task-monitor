# Security policy

## Supported versions

Security fixes are provided for the latest released major/minor line of `dsh-task-monitor` (currently 1.x).

## Reporting a vulnerability

Please report suspected vulnerabilities privately through GitHub's **Security → Report a vulnerability** form for this repository:

<https://github.com/DonnYep/dsh-task-monitor/security/advisories/new>

Do not open a public issue for a security problem. Please include:

- the affected version and DSH version;
- a minimal reproduction;
- the impact you believe is possible;
- any suggested mitigation.

The maintainer will acknowledge the report as soon as practical, investigate it, and coordinate disclosure with you.

## Scope notes

`dsh-task-monitor` is intentionally small: it reads DSH's in-page Session and Workspace snapshots, registers a right-sidebar page and a conversation-header action, and makes no network requests. It does not accept remote input, credentials, or files. The installer invokes the local DSH CLI to add this package to a profile; review the scripts before running them, as you would with any local installer.

Please do not put secrets, tokens, or private session contents into public issues, screenshots, or pull requests.
