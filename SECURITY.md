# Security policy

## Supported version

Only the latest version (1.x) receives fixes.

## Reporting a vulnerability

Do not open a public issue. Use **Security, Report a vulnerability** on the
GitHub repository (private vulnerability reporting), or contact Mohammed Talbani
through their GitHub profile. Include the steps to reproduce and the effect.

Test only on your own copy with invented data. Never access other people's data
or disturb a running service.

## Protections in place

See the "Sécurité" section of [README.md](README.md). Before putting the
application online, serve it over HTTPS from a production server: the Vite
development server is not meant to face the internet.
