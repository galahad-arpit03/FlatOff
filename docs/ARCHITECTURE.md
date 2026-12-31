# How the app is built

One React and TypeScript app runs in the browser, installs to the home screen, and is packaged for Android with Capacitor.

| Path | What's there |
| --- | --- |
| `app/src/domain/types.ts` | The data model |
| `app/src/domain/logic.ts` | Every booking, pricing, refund, scheduling and warranty rule |
| `app/src/domain/catalog.ts` | Services, prices, and the sample society and providers |
| `app/src/domain/seed.ts` | Sample groups for a new sign-in |
| `app/src/store.tsx` | Holds the state and saves it on the device |
| `app/src/resident.tsx`, `staff.tsx`, `auth.tsx` | Screens |
| `app/android` | Android project |
| `website` | Marketing site: plain HTML, CSS and JavaScript |

## How a change happens

1. A screen calls `act(...)` with one of the functions in `logic.ts`.
2. The function runs on a copy of the state.
3. If a rule is broken it throws `RuleError`. The message is shown and nothing changes.
4. Otherwise the copy becomes the new state and is saved to local storage.

Rules never touch the screen or the network, so they can be tested directly and reused on a server.

## Adding the backend

The backend and database are the next phase. To connect them:

1. Move `domain/` to a shared package and run the same rules on the server, inside database transactions.
2. Make `act` in `store.tsx` send the action to the API, then replace the local state with the reply.
3. Replace the simulated parts: SMS codes, UPI payments, push notifications, and cutoffs run by a server clock.
4. Give providers and admins their own sign-in. The role switch in Profile is for the preview only.
5. Remove `advanceDemo`, `addNeighbours`, `seed.ts` and the preview controls.
