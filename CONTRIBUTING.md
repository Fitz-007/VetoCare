# Contributing

VétoCare belongs to Mohammed Talbani (see [LICENSE](LICENSE)). Suggestions and fixes are welcome.

## Before you start

- Open an issue describing the problem or idea, and wait for a reply before large changes.
- Security problems do not go in issues: follow [SECURITY.md](SECURITY.md).

## Ownership of contributions

By submitting a contribution you confirm that you wrote it, and you assign all
rights in it to Mohammed Talbani, or, where assignment is not possible, grant an
exclusive, perpetual, worldwide, royalty-free licence to use, change, license
and sell it. You may be credited as a contributor; authorship and ownership of
the software do not change.

## Working on the code

    npm install
    npm run dev
    npm test
    npm run build

- Copy `.env.example` to `.env`; never commit `.env` or any real client data.
- With `SUPABASE_DB_URL` set, the app writes to that database. Leave it empty while testing.
- Interface text is written in French; add each new sentence to `src/clinic/i18n/` in all languages.
- Add a test for any new rule. `npm test` and `npm run build` must pass.
