# iCloud: container, Production schema and simulator

**Rule:** before the first signed build with iCloud, create the container and link it to the app ID in the developer portal,
then create the record type in the CloudKit console and deploy it to Production.

**Why:** (2026-12-25)
- The App Store Connect API can switch the capability on, but cannot create the container; the archive failed until it was linked.
- The portal adds `iCloud.` to the identifier by itself. Typing it as well gives `iCloud.iCloud.…`, and a container cannot be deleted.
- TestFlight builds use the Production environment, where record types are not created on the fly.
- An unsigned simulator build has no entitlement, and CloudKit then stops the app. Tests use `FAKECLOUD` (a folder) instead.
- When the record was deleted on the server, saving with the old stamp fails for ever. Forget the stamp when nothing is found.

**How to apply:** simulator results with `FAKECLOUD` prove the joining of games, not iCloud itself. Test that on two real devices.
