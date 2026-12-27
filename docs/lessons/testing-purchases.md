# Testing purchases without paying

**Rules**
- The first launch after an install talks to the real sandbox and asks for an Apple Account, even when the test makes an `SKTestSession`. Launch once with a
  session, delete what the app has noted, and test from the second launch. Turn parallel testing off, or the test runs on a copy of the simulator.
- Give the pretended store another price (2.49) once. Only then is it clear which store has answered.
- An empty list of purchases is not "nothing bought". `Shop.swift` locks a known world again only when the App Store names a date on which it was given back.
- Some answers come by themselves (approval, code, refund, purchase on another device). The page is told through `window.shopChanged`; no button waits for them.
- A part put into another file's panel acts when the finger is lifted: Christmas swallows the click of a finger (`tap.js`).
- Look at the card in the app: WebKit drew the round padlock of the door as an egg (`aspect-ratio` with a width in per cent). Chrome drew a circle.

**Why:** 2026-12-27. The first test in the simulator showed the right price and then a sign-in window: it was the sandbox, not the test file.

**How to apply:** `t_shop.mjs` plays every answer of the store in the browser (`play.html#shop`). In a DEBUG build `SHOP=none|all|free|garden,wild` and
`SHOP_ANSWER=pending|cancelled|failed|offline` fix the state. `ios/Shop.storekit` is the store for running from Xcode.
Not checked: a real purchase, a real code, and Ask to Buy with a real family.

## Questions to the App Store may never come back
A purchase on iOS 26 once hung in a test. So: a question about what is owned never waits for an older one (`refresh()` in `Shop.swift` numbers them), news from the store is never held up by a question, and the card for grown-ups can be used again after 30 seconds (`SLOW` in `shop-ui.js`). A purchase that comes through later opens its world by itself.

## Accepted: a purchase made in TestFlight stays
The app keeps a world open until the App Store says it was given back; "no answer" is not a "no". So a tester who bought for nothing in TestFlight and then installs the App Store version over it keeps the world. That is wanted: locking out somebody who paid would be worse.

## "Cancelled" is also what a refused sign-in looks like
When the App Store refuses the sign-in after a correct password, StoreKit tells the app `userCancelled`. The card said nothing then and looked broken (first test on a real phone, build 14). Since build 15 every cancelled purchase, restore or code gets one calm sentence. One developer's report ties this to the first TestFlight purchase on iOS 27; not confirmed by Apple.

## The first purchases go to review together with an app version
"Add for Review" on the version does not take the products along. They have to be chosen on the version page, and the review must list every one. After submitting, check the items of the review, not only the state of the version: a product that is still READY_TO_SUBMIT is not in it.
