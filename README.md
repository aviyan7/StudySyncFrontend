# StudySync Frontend

StudySync is a social study space built with Angular 15. Members can share posts and groups, plan collaborative study sessions, track focus blocks, and keep a personal library of useful resources.

## Run locally

1. Install Node.js and the project dependencies:
   ```sh
   npm ci --legacy-peer-deps
   ```
2. Start the StudySync backend and configure its database and mail credentials.
3. Check `src/environments/environment.ts` and set `baseUrl` to the backend API root (default `http://localhost:8080/api/v1`).
4. Start the frontend:
   ```sh
   npm start
   ```
5. Open `http://localhost:4200/` and sign in.

## Study workspace

Open **Study Workspace** from the navigation menu. It includes:

- **Study sessions:** schedule a group session with times, optional meeting link and capacity; members can join or leave, and the organizer can cancel.
- **Focus timer:** choose a focus block, pause/resume it, finish early, and review personal daily, weekly, and lifetime focus totals.
- **Resource library:** share HTTP(S) links with a group and save or remove resources from a personal reading list.

The workspace is responsive for mobile and desktop. It requires an authenticated account and at least one group membership for group sessions and resources.

## Build and tests

```sh
npm run build -- --configuration production
npm test -- --watch=false --browsers=ChromeHeadless --include=src/app/feature_module/study-workspace/study-workspace.component.spec.ts
```

The headless test command may need a Chrome/Chromium executable configured with `CHROME_BIN` in container environments.
