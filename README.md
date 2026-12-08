# Famappy

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.0.7.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Deploying firestore indexes and rules

After implementing new logic for creating a new collection in firestore (and later be able to add/read/update/remove documents),
it is necessary to add those in both the firestore.indexes.json and firestore.rules files. Those must then be deployed to firestore.

Use the following command: "firebase deploy --only firestore". This will deploy both files.

- If wanting to deploy only the rules for instance, write: "firebase deploy --only firestore:rules"
- If wanting to deploy only the indexes for instance, write: "firebase deploy --only firestore:indexes"

The creating of the index always takes a few minutes, be patient before using the application.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Offline support

The production build includes Angular's service worker, which caches the
application shell after the app has been opened online. Firestore uses
persistent browser storage, so data from queries already loaded on the device
can be available without a connection. Firestore also queues supported writes
and syncs them when connectivity returns. The app shows a notice when the
browser reports that it is offline.

For shopping-center use, open the installed app and load the shopping lists (and
any other data you need) while online before leaving. Offline support is limited
to data and static assets already cached by the browser; it does not guarantee
that every screen, new sign-in, remote image, or external font/icon will work
offline. Data stays in the browser's persistent cache, so use this on a trusted
personal device rather than a shared or public one.

To try it locally, build and serve the production output over HTTPS (or
localhost), open the app once while online, then use browser developer tools to
switch to offline mode and reload. The service worker is intentionally disabled
in the development server.

## Daily meal push reminders

The home-page banner appears when the app is open. Optional Web Push reminders
are sent by a scheduled Cloud Function around 9:00 in the device's saved
timezone, including when the app is closed. The schedule checks every five
minutes during the 9:00 hour and sends at most one reminder per device and
local day. A device must have a parent selected and notifications enabled on
the Members page.

Push delivery requires a production build served over HTTPS (or localhost);
`ng serve` does not enable Angular's service worker. It also requires a Firebase
project with scheduled Cloud Functions/Cloud Scheduler available and the
associated billing plan enabled.

Configure Web Push before enabling reminders:

1. Generate a VAPID key pair once from the Functions package:

   ```bash
   cd functions
   npx web-push generate-vapid-keys
   ```

   Keep the private key secure and preserve the pair. Replacing it requires
   devices to subscribe again.
2. Store both keys in Firebase Secret Manager:

   ```bash
   firebase functions:secrets:set WEB_PUSH_VAPID_PUBLIC_KEY
   firebase functions:secrets:set WEB_PUSH_VAPID_PRIVATE_KEY
   ```

3. Set `webPushVapidPublicKey` in the build's
   `src/environments/environment.ts` to the matching public key. Do not put the
   private key in frontend code or commit it.
4. When deploying the Function, provide `WEB_PUSH_CONTACT` as a `mailto:` or
   HTTPS contact address when prompted.
5. Deploy the Firestore rules and Functions, then build and deploy the app:

   ```bash
   firebase deploy --only firestore:rules,functions
   npm run build
   firebase deploy --only hosting
   ```

On each device, open the deployed app, select the parent who uses that device,
and enable meal reminders on the Members page. The selected parent and
subscription are stored per device; meals are matched against that parent's
assignments for the device's local calendar date.

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
