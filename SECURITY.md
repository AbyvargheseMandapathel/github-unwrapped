# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

Report them privately instead:

- GitHub: use **Report a vulnerability** on this repository's Security tab, or
- X: send a direct message to [@abyvarghese2000](https://x.com/abyvarghese2000).

Include what you found, how to reproduce it, and what an attacker could do with it. You should get a reply within a few days. Once a fix is live, you are welcome to publish the details.

## Scope

In scope: this code and the live site at https://gitwrapped.site, especially:

- sponsor checkout, payment webhooks, refunds and the signed admin review links
- anything that exposes server secrets or private data such as sponsor emails
- injection or XSS through GitHub usernames or sponsor details

Out of scope: denial of service and load testing, spam, social engineering, and reports from automated scanners with no working proof.

## Secrets

The repository holds no secrets. All keys (GitHub, Dodo Payments, Resend, database, Redis, Umami) live only in the server's environment. `.env.example` contains placeholders only.
