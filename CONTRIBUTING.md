# Contributing

Pull requests welcome. These are mainly notes for myself.

## Working on it

Needs Node 22.12 or newer.

```
npm install
npm run dev
npm run check
npm test
```

People already have this installed, with their token and recipes saved on their
device. These can't change without breaking them:

- The address, and `start_url` in `public/manifest.json`
- The storage keys in `src/lib/storage.ts`, and the existing recipe fields. New
  recipe fields have to be optional.
- The `service-worker.js` filename, and its `SKIP_WAITING` message
- The `#/`, `#/login`, `#/settings` and `#/edit` routes
- The four Slack scopes that existing tokens have

## Releasing a new version

1. In the pull request, update CHANGELOG.md and `docs/screenshots.png` if needed,
   and set the version:
    ```
    npm version minor --no-git-tag-version
    ```
2. Merge it. That publishes the app.
3. Tag the merge, using the new version:
    ```
    git tag v2.0.0
    git push origin v2.0.0
    ```
