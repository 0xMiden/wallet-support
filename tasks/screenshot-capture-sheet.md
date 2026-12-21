# Screenshot capture sheet

## Funds recovery walkthrough supplied on 2026-11-10

Article 84 (FAQ 61) uses five original Bread PNGs and one prepared MetaMask PNG from the supplied
`Recover the stuck Bridge in` folder. The five Bread screens show the extension; the last screen
shows MetaMask on a phone. The wallet release was not supplied. Keep the Bread captures unchanged,
including their full height and existing highlight. The article identifies the platform and treats
addresses, networks and amounts as examples.

E72 to E75 were replaced on 2026-12-08 by wallet 1.19.1 captures (see *Extension update to 1.19.1*).

| Original | Shipped file | Dimensions |
|---|---|---|
| `2.png` | `E71-recover-advanced-settings.png` | 555 × 865 |
| `5.png` | `E72-recover-locked-balance.png` | 544 × 1392 |
| `6.png` | `E73-recover-request-withdrawal.png` | 547 × 1384 |
| `7.png` | `E74-recover-withdrawal-countdown.png` | 550 × 1389 |
| `8.png` | `E75-recover-withdrawal-available.png` | 549 × 1384 |
| `3rd final withdrawal metamask pop up.PNG` | `E76-recover-metamask-withdraw.png` | 540 × 1102 |

The final phone capture follows the current phone preparation standard from the 1.16.2 Mobile
retake: remove device chrome and scale to 540px wide, displayed at 270px. The original is 1206 × 2622;
its top 160px (status bar and return-to-Camera label) are removed, and the remaining screen is scaled
proportionally to 540 × 1102. No home indicator or wallet address is visible in this capture. The
original source file remains unchanged. The native-resolution exception was removed; the existing
520–1200px capture limits, exact dimensions and 400 KB ceiling apply. The connection QR code and the
intermediate connection/request pop-ups are explained in text rather than embedded.

## Earlier capture runs

For Ivan's capture run, on both platforms. The positions are §7 of `tasks/content-proposal.md`; tick them
off in the screenshot capture list in `tasks/todo.md`.

**Version captured against, per run.** The two runs happen at different times on different builds, so the
version is recorded once per run rather than once for the sheet: a reader needs to know which build a
given screenshot came from, and "the store release" stops meaning anything as soon as the store moves.

| Run | Version | State |
|---|---|---|
| Extension | **1.16.1** | done, 2026-09-16 to 2026-09-25, by hand |
| Extension retake (issue #34) | **1.16.2** | done, 2026-10-01, automated; see *Extension retake on 1.16.2* below |
| Mobile | 1.16.1 | done, 2026-09-24, by hand; the 1.16.2 retake is a separate run |
| Mobile retake (issue #34) | **1.16.2** | done, 2026-10-02, by hand on iPhone; see *Mobile retake on 1.16.2* below |
| Extension, Earn articles | **1.16.2** | done, 2026-10-06, automated; E35 to E47, see *L. Earn* below. E46 is to be retaken |
| Extension, Settings FAQs | **1.17.1** | done, 2026-10-09, automated; E48 to E65, see *M. Settings* below |
| Extension, mainnet audit | **1.17.6** | done, 2026-10-25, automated on mainnet; 23 retaken, see *Extension mainnet audit on 1.17.6* below |
| Extension, 1.17.7 update | **1.17.7** | done, 2026-10-26, automated on mainnet; 22 retaken, see *Extension update to 1.17.7* below. Earn withdrawal not captured |
| Mobile, 1.19.1 update | **1.19.1** | done, 2026-12-08, on Android over adb, M17a and M01 on Ivan's iPhone; 18 retaken, see *Mobile update to 1.19.1* below |
| FAQ 91, post-quantum signing | **1.19.1** | done, 2026-12-08, Extension side panel; four new, E83 to E86, see *Post-quantum signing, FAQ 91* below |
| Extension, 1.19.1 update | **1.19.1** | done, 2026-12-08, automated on mainnet, Miden Bridge with real funds; see *Extension update to 1.19.1* below. MetaMask side-panel retakes (E66b, E67b, E67c) and E80 the same day; E67, E69b, E70 and E82 placed once their captions were approved (u191-03e, u191-72e, u191-72g, u191-85a) |
| Extension, 1.19.5 update | **1.19.5** | partly done, 2026-12-17, automated on mainnet; twelve retaken, see *Extension update to 1.19.5* below. E35 not yet retaken |
| Mobile, 1.19.5 update | **1.19.5** | partly done, 2026-12-17, on Android over adb; M05, M15, M15a and M15b retaken, see *Mobile update to 1.19.5* below. M17a kept from 1.19.1 for now (Ivan) |
| Extension, 1.19.6 update | **1.19.6** | done, 2026-12-21, automated on mainnet; E24 to E27, E30 and E31 retaken, see *Extension update to 1.19.6* below |
| Mobile, 1.19.6 update | **1.19.6** | done, 2026-12-21, on Android over adb; M05a, M17 and M17a retaken, see *Mobile update to 1.19.6* below |

1.16.1 is what Settings reports in the build being captured. It supersedes the 1.16.0 this sheet carried,
which came from the store listing — the installed build is the authority, not the listing.

## Mobile update to 1.19.6 (2026-12-21)

Taken on **1.19.6** on mainnet, on the Samsung SM-A276B (`com.miden.wallet.debug`, *1.19.6-debug*), the same way
as the 1.19.5 run: `adb exec-out screencap`, the status and navigation bars cropped off, scaled to 540 wide,
addresses removed. File names and sizes are unchanged.

- M05a (article 03, phone step 2): **Receive**, **Cross-chain**, with MetaMask disconnected first through
  **Connect another wallet**, so **Bridge in** shows the **Bring your crypto to Miden** picture and **Connect wallet**
  (`WalletDepositEntry.tsx` at v1.19.6). No address on it. Caption from card u196-m05a.
- M17 (article 72, phone step 8): a real send of 4 USDCX to Ivan's MetaMask on Ethereum over Circle xReserve
  (Ivan's yes, 2026-12-21; 4 rather than 5 because the phone held 4.83 USDCX). The **You bridged** page, Status
  **Awaiting burn**; the **To** address and its explorer arrow are removed. The caption in card u196-m17 named
  **Transfer Details**, a heading only screen readers get (`DetailSection.tsx` at v1.19.6, `sr-only`), so the
  caption is the corrected card u196-m17b (approved by Ivan, 2026-12-21).
- M17a (article 72, phone step 9): the same withdrawal's **Transaction** page, Status **Confirmed**, with the
  **To** address removed. It replaces the 1.19.1 iPhone picture. On Android the status can't pass **Burn
  confirmed** on its own (0xMiden/wallet#2576, still open on 2026-12-21: the mapping endpoint drops
  `Access-Control-Allow-Origin` for the WebView's headers; `withdrawal-status-api.ts` reads it natively on iOS
  only). With Ivan's yes, the debug build's DevTools port answered that one route, at the response stage, with
  the server's own reply plus the missing header (`C:\BreadCapture\phone-cdp\relay-mapping.mjs`, the same idea
  as E70's `midenWithdrawalId`). Circle had already paid out, so Bread read **Confirmed** and **Receiving Tx**
  from Circle's own reply. The relay ran about a minute, then was stopped and the port forward removed. The
  caption still matches.

## Extension update to 1.19.6 (2026-12-21)

Taken on **1.19.6** on mainnet in the capture profile (read on **Profile** and as installed: *1.19.6*, the
`v1.19.6` tag), after Ivan restarted the wallet to update it. File names, IDs and sizes are unchanged. On 1.19.6
**Activity** is back in the bottom bar (the pulse-line icon), as articles 41 and 42 now say.

- E24 to E27: a real 0.1 USDCX transfer from Ivan's phone wallet, with **Auto-accept USDCX transfers** off,
  accepted with **Accept Transfer** (flow `accept-1196`).
- E30 and E31: a second 0.1 USDCX transfer, the wallet closed 5 seconds after **Accept Transfer**; on the next
  start the row read **Failed** with **Retry** (flows `interrupt-1196`, `retry-1196`). `failInterruptedTransactions`
  (`src/lib/miden/transaction/cancel.ts`) is unchanged from v1.19.5; `transaction-processor.ts` only adds a wallet
  storage check. Afterwards **Retry** accepted it, **Confirmed**, and auto-accept was turned back on.

## Mobile update to 1.19.5 (2026-12-17)

Taken on **1.19.5** on mainnet, on the Samsung SM-A276B, the same way as the 1.19.1 run: a debug build of the
`v1.19.5` tag (the release plus the intercom fallback and a `.debug` app id), `adb exec-out screencap`, the
status and navigation bars cropped off, scaled to 540 wide, addresses removed and the QR code on M05 kept.
Ivan said the phone shows the same screens as the iPhone (2026-12-17). File names and sizes are unchanged.

- Retaken for article 03: M05 (card act-s03). Its caption still matches.
- Retaken for article 72: M15, M15a and M15b (card act-s72), stopped on **Send to** with Ethereum chosen;
  nothing was sent. On 1.19.5 the Send to page has no **Network** heading and the QR code button shows only
  its icon (`SelectRecipient.tsx` at v1.19.5), so step 2 and the M15 and M15a captions changed with cards
  act-s72c, act-s72d and act-s72e (approved by Ivan, 2026-12-17). M15b's caption still matches.
- M17a not retaken: the phone's Activity has no withdrawal marked **Confirmed** (both of its **Burn USDCx**
  entries read **Payout delayed**), and 0xMiden/wallet#2576 is still open. Ivan's iPhone still showed the
  pre-1.19.5 Transaction page, with the detail rows in outlined boxes (`DetailSection.tsx`: outline at v1.19.4,
  plain at v1.19.5), so Ivan kept the 1.19.1 M17a for now (2026-12-17). Its caption still holds. Retake it on
  the iPhone once Bread there is on 1.19.5: the 3 Dec 2026 5 USDCX withdrawal, **Confirmed**, sent as a file.

## Extension update to 1.19.5 (2026-12-17)

Taken on **1.19.5** on mainnet in the capture profile (read on **Profile** as *Version 1.19.5*, installed as
`1.19.5_0`, the `v1.19.5` tag), after Chrome updated the extension and the wallet's **Restart to update** was
pressed. File names, IDs and sizes are unchanged. The retakes were approved on the review cards act-s21,
act-s31a, act-s31b, act-s41, act-s42, act-s52, u195-e83 and u195-e84.

- Retaken: E19 (Home), E20, E28 and E48 (Profile); E24 to E27 (a real 0.1 USDCX transfer from Ivan, accepted with
  **Auto-accept USDCX transfers** off, then turned back on); E83 and E84, with the captions of u195-e83 and u195-e84.
- E48 is scrolled so **Recovery Phrase** under **Security** sits above the bottom bar: the **Rewards** card on 1.19.5
  pushes it below the fold at the top of **Profile**, where E28 is taken.
- E83, E84 and E19 were taken after the capture wallet was switched back from Falcon to ECDSA (Ivan's yes,
  2026-12-17; maximum network fee 0.00021 USDCX). New accounts start on ECDSA (`NEW_ACCOUNT_AUTH_SCHEME` in
  `src/lib/miden/back/vault.ts`), and on Falcon Home shows a **PQ** badge most users never see
  (`WalletPostQuantumBadge`). E84 stops on the picker with Falcon selected; **Review switch** is not pressed.
- E30 and E31: a third real 0.1 USDCX transfer from Ivan, with **Auto-accept USDCX transfers** off. The wallet was
  closed 5 seconds after **Accept Transfer**; on the next start the row read **Failed** with **Retry**. Why the timing
  matters: at v1.19.5 an accept still **Queued** when the browser closes is resumed on the next start
  (`setupTransactionProcessor` in `src/lib/miden/back/transaction-processor.ts`), and one already being generated is
  failed on the cold start and not retried (`failInterruptedTransactions` in `src/lib/miden/transaction/cancel.ts`).
  A first try closed the wallet the moment it read **Accepting…**; the accept resumed and finished, **Confirmed**.
  After the pictures, **Retry** accepted the transfer, **Confirmed**, and auto-accept was turned back on.
- Not retaken: E35. Earn showed **Temporarily unavailable** (its outside
  service was down) on every try that day. E38, E41, E42 and E47 wait for Earn on mainnet.

## Post-quantum signing, FAQ 91 (2026-12-08)

Four new positions for FAQ 91, taken on **1.19.1** in the capture profile's side panel (360 × 858 at 1.5x, so
540 × 1287, whole panel, registered full height like the other Extension captures):

- **E83-pq-cryptography** (step 2): **Cryptography**, with **Switch signature scheme** reading **ECDSA**
  (taken 2026-12-07, before the switch).
- **E84-pq-choose-scheme** (step 3): the scheme choice with **Falcon** selected and **Review switch**.
- **E85-pq-review-switch** (step 4): **Switch to Falcon**. The full account address under **Address** is
  painted out with the card's white; the label stays.
- **E86-pq-switched** (step 6): **Signature scheme switched**, after a real switch (Ivan's yes, 2026-12-08).

**The capture wallet now uses Falcon.** Its **Cryptography** row reads **Falcon** from here on. To retake E83
or E84 as they are, switch it back to ECDSA first (the same steps, choosing **ECDSA**).

## Mobile update to 1.19.1 (2026-12-08)

Taken on **1.19.1** on mainnet, on a Samsung SM-A276B running a debug build of the `v1.19.1` tag (the
release plus the intercom fallback and a `.debug` app id), with `adb exec-out screencap`. Each capture is
cropped of the status and navigation bars and scaled to 540 wide. Addresses are removed rather than
blurred (Ivan); the QR code on M05 stays as the wallet shows it. M17a is Ivan's own iPhone screenshot on
1.19.1, because on Android a USDCX withdrawal can't reach **Confirmed** until 0xMiden/wallet#2576 is fixed.
File names and IDs are unchanged.

- Retaken for article 03: M05, M05a, M05b, M05d, M05e, M06 and M06a. No deposit was sent; the run stopped
  on the review and left with Back. M06a shows the Circle fee on the Fast route, as 1.19.1 does; Ivan kept
  it as the screen reads (2026-12-08). Retake it once the wallet fixes that.
- Retaken for article 72: M15 to M16a with 5 USDCX, stopped on **Review Details**; M16b and M17 from a real
  5 USDCX send to Ivan's MetaMask on Ethereum; M17a.
- Retaken for article 01: M01, from Ivan's own iPhone screenshot of the App Store listing with **Get**
  (2026-12-08). Cropped of the status bar, the back and share buttons and the tab bar, scaled to 540 wide
  (it was 530), with the box on **Get** redrawn to the Annotation spec (6px, #E61B1B) so it matches the
  old M01 and its caption. His install-sheet screenshot was not used: it shows his Apple account email.
- Retaken for article 03, later the same day: M05c, M06b, M07 and M07a, from a real 1.02 USDC Fast deposit
  from Ethereum with Ivan's MetaMask app (Ivan, 2026-12-08), so M07a now follows the Fast route of M06 and
  M06a. On M06b MetaMask shows **High-risk approval** for the spender, Epoch's contract (checked against
  Epoch's live service and the wallet code), capped at 1.010506 USDC; reported to Ivan.
## Extension update to 1.19.1 (2026-12-08)

Taken on **1.19.1** on mainnet in the capture profile. File names and IDs are unchanged; the sizes are in
`SCREENSHOT_SIZES`.

- Retaken: E19 to E28, E32 to E34 and E48 to E65 (the side panel, 360 x 858 at 1.5x); E71, without the red
  box; E01 and E01a (see their positions).
- Miden Bridge, articles 03 and 72: E66d, E67a, E68, E69 and E69a, from a real 1 USDC deposit from Ethereum
  (Circle, delivered in 1m 8s) and a real 1 USDCx withdrawal to Arbitrum, with Ivan's MetaMask installed in the
  capture profile (Ivan, 2026-12-08). The bridge is captured at 1360 x 1100 and 1.5x and cropped to an
  840-wide column around its card, never scaled. Bread's connect window (E66d) is the window's own page at
  1.5x, 663 x 1110, without the Windows frame of the hand captures. MetaMask 13.60 opens its requests in
  Chrome's side panel by default; they were read and confirmed there.
- Recovery, articles 84 and 85, from a simulated stuck Fast deposit (Ivan, 2026-12-08: "Cant we do this in
  simulation? I think its fine"). The capture driver's `mockLock` step answers only The Compact's two reads,
  `balanceOf` and `getForcedWithdrawalStatus`, in the test browser; every other request reaches the network, and no
  step presses a button that asks for a transaction, so nothing is signed or sent.
  - E72 to E75: Bread's own Recover page, 5.451398 USDC locked on Polygon (the example of the earlier pictures and
    E76), with Ivan's phone MetaMask connected over WalletConnect, the only way the extension page connects. Side
    panel captures, 540 x 1287. On E73 to E75 the full wallet address under **Wallet** is removed, filled with the
    card's colour as on the phone captures; the shortened address in the warning stays.
  - E77 to E81: Miden Bridge's Recovery page, 250 USDC on Polygon, with the MetaMask installed in the test browser,
    cropped to the page column like the other bridge pictures. E77 is taken after **Disconnect**.
- Taken, placed once their captions are approved: E67 and E69b (review cards u191-03e and u191-72e), and E82
  (u191-85a): the bridge shows its **Withdrawal complete.** note only right after a real withdrawal confirms.
- MetaMask's side panel, article 03 (Ivan, 2026-12-08: retake them the new way): E66b, E67b and E67c, from a
  second real 1 USDC deposit from Ethereum (Circle, delivered in 44s). Page automation can't see the side panel,
  so `winshot.ps1 -Panel` has the capture Chrome draw its own window (PrintWindow) and cuts the picture to
  MetaMask's page, without Chrome's panel header: 540 x 1287 at 1.5x. Each request was read, checked and
  confirmed with `ui.ps1`.
- E80 retaken in the same simulation with `inSeconds` 3890, so it reads 64m 47s, under the article's 65 minutes.
- E76, MetaMask's phone app, still matches: its layout is the one on M07, taken on Android the same day. It can't
  be retaken from the simulated lock.
- E70 by simulation (Ivan, 2026-12-08), from the real 1 USDCx withdrawal to Arbitrum that Circle paid. The bridge's
  own withdrawal-ID lookup returns 502 while Miden's service answers for the same burn note, so the receipt stays at
  **Waiting for withdrawal ID**. In the test browser only that lookup was answered, with Miden's own live reply; the
  receipt then reads **Complete** with every step ticked. Cropped to the card down to the burn note ID, 840 x 575.
- E82 cropped from the same recovery simulation as E77 to E81, 840 x 611.
- Not retaken: E35 to E47 (Earn).

## Extension update to 1.17.7 (2026-10-26)

Taken on **1.17.7** on mainnet (read on **Profile** as *Version 1.17.7*, in the capture profile as `1.17.7_0`,
and as the `v1.17.7` tag), in a fresh capture profile with the mainnet account restored, after the 1.17.7
release changed Home, the Guardian screens and the Activity rows. File names, IDs and sizes are unchanged.

- Retaken: E19 to E23 and E32 to E34 (a real Guardian switch, Koda to LambdaClass); E24 to E27 (Ivan sent
  0.01 USDCX with **Auto-accept USDCX transfers** off, then the transfer was accepted); E30 and E31 (a second
  0.01 USDCX transfer, the wallet closed while accepting, so **Retry** is real); E28 and E48 (top of
  **Profile**); E35 to E40 (a 1 USDCX deposit into Aave V3 USDC on Arbitrum; E39 is from a second, 0.5 USDCX
  deposit). E35 to E40 went into PR #54 with FAQ 44.
- E24 and E30 show the two Earn deposits as **Pending** further down the **All** list: neither had settled
  when they were taken.
- Not taken: E41 to E46. Epoch's positions service returned 502 for the three-chain request the wallet
  makes, and both deposits stayed **Pending**, so no position could be opened or withdrawn. FAQ 46 gives its
  steps without screenshots until a mainnet withdrawal can be captured. E41, E42 and E47 stay the 1.16.2
  Testnet captures, labelled as such in FAQs 45 and 49.
- Unchanged apart from the redrawn back arrow: E49 to E65 and E29. Not retaken.
- The Earn amount screens spell the token **USDCx** while the rest of the wallet writes **USDCX**; reported
  to the wallet team by Ivan.

## Extension mainnet audit on 1.17.6 (2026-10-25)

Every Extension screenshot an article shows was compared, as an image, with the same screen on
**1.17.6** (read in Settings as *Version 1.17.6*, in the capture profile as `1.17.6_0`, and as the
`v1.17.6` tag). The wallet was a mainnet account restored into a fresh capture profile. The mainnet
Welcome opens with seven clicks on the logo, then **I don't have a code** > **Recover your account**.
File names, IDs and sizes are unchanged.

- Retaken: E19 to E28, E32 to E34, E48, E57 to E59, E30, E31, E61, E63 to E65 (the test contact was a second
  mainnet address of Ivan's, deleted afterwards). E30 and E31 show a real **Retry**: Ivan sent a
  transfer and the wallet was closed while the accept was processing. **Profile** replaces **Settings** and the tab
  bar has four icons; the Guardian list, the Activity tabs (**Transfer** replaces **Received**) and the
  spending-limit chips changed.
- Unchanged, kept: E49 to E56, E60, E62. E52 differs only by an empty password placeholder.
- Not retaken: E01, E01a and E02 (taken by hand); E35 to E47 (Earn is not available on mainnet).
- Side panel: 1.17.6 opens a popup until a person finishes onboarding. The real panel, opened by
  hand, measured 540 x 1287, the same as the 360 x 858 tab at 1.5x.

## Extension retake on 1.16.2 (issue #34, 2026-10-01)

Every Bread Wallet capture on the Extension tab was retaken on **1.16.2**, read in three places that
agree: **Settings** (*Version 1.16.2*), the Chrome Web Store install in the capture profile
(`1.16.2_0`), and the `v1.16.2` tag of 0xMiden/wallet. File names and IDs are unchanged.

**Method.** Real Google Chrome on Windows, in a capture profile of its own with nothing but Bread
Wallet installed from the Web Store and a throwaway testnet wallet. A script drives it over a private
pipe, with Chrome's sandbox on and none of the automation tool's default switches, and checks the
browser's command line before every run. Each page gets fixed device metrics, asserted before the file
is saved, so a capture comes out the same size every run:

| Surface | Viewport, CSS px | Scale | File |
|---|---|---|---|
| Sidebar (E07 onward) | 360 x 858, the real side panel's size | 1.5 | **540 x 1287** |
| Onboarding page (E03 to E06b, E13 to E16a) | 1360 x 1100, cropped to a 548 px centred column | 1.5 | **822** wide |

The sidebar is captured by opening the side panel's own page in a tab at the panel's size. Checked
against the real side panel opened from the toolbar: the two are pixel-identical (0 differing pixels),
both 540 px wide. **540 px is the sidebar width from this run on**, approved by Ivan 2026-10-01; it
replaces the 526 to 593 px of the hand captures.

Sizes from this run, which supersede the sizes given under each position above:

- E03 822 x 825 · E04 822 x 1002 · E05 822 x 867 · E06 822 x 1409 · E06a 822 x 444
- E06b-create-help-improve 822 x 842 (new: **Help improve Wallet**, between **Creating your wallet…** and
  **Your wallet is ready!**)
- E13 822 x 825 · E14 822 x 1002 · E15 822 x 1143 (boxes empty) · E15a 822 x 867 · E16 822 x 1161 ·
  E16a 822 x 821
- E07, E07a-fund-funding (new: the card showing **Funding**), E08, E16b, E19 to E34: 540 x 1287 each.
  E16b is now the sidebar showing **Rotating your everyday key**, which is where 1.16.2 shows it.

E06, E15 and E16b are shown whole rather than split (Ivan, 2026-10-01). No capture carries a box.
E01, E01a and E02 (Chrome's own screens) were not retaken. **E14a-restore-import-type**, 822 x 615
(new, 2026-10-01): the **Choose your import type** page after the testnet notice, with **Import with
recovery phrase**, quoted as the button reads (Ivan's ruling on on-screen labels). Q2's answer below
no longer holds for 1.16.2: the page is back.

## Mobile retake on 1.16.2 (issue #34, 2026-10-02)

Every Mobile capture except M01 was retaken on **1.16.2** (build 13, read on the phone over USB), on
iPhone, by Ivan: the phone's own screenshots, cropped of the status bar and home indicator on the phone,
then scaled to **540px wide** to match the sidebar set from the 1.16.2 Extension run. M01, the App
Store listing, was unchanged and keeps its 530px capture.

- New: **M04b-create-help-improve** (**Help improve Wallet**, after **Open wallet** on create, unlike the
  Extension where it comes before **Your wallet is ready!**), **M05a-fund-funding** (the card showing
  **Funding**) and **M10b-restore-import-type** (**Choose your import type**).
- Retired: **M06-fund-wallet-funded**. 1.16.2 shows no **Wallet funded** sheet; the card turns to
  **Funding** instead.
- M12 shows the phrase typed and blurred by Ivan, and the new **Import with key instead** link, which
  the article does not mention.
- **Help improve Wallet** did not appear on restore.

## Image spec — keep this open while capturing

**Every capture is at least 2x: at least twice the width it will be shown at.** That one rule is what
makes the set look like a set. It is crisp on a modern display, and with the stroke set by the
capture's width (under Annotation) the box always lands at 3px on screen, whatever the capture is of.

The article column is at most **680px** (68ch, `--measure`) and never wider, so 680px is the widest any
image is ever shown. An image wider than the column is scaled down to fit it; an image narrower than the
column is shown at its own size. A capture tagged `'narrow'` is the exception: it is shown at half its
width, which is life size for a 200% capture.

### Two categories, decided by how wide the surface naturally is

Not by who owns it. Bread Wallet's sidebar is a narrow panel like a Chrome menu, not like a full tab.

| | **A · Fills the column** | **B · A narrow panel, menu or dialog** |
|---|---|---|
| What | A page in a browser tab — the whole tab, or the part of it that matters (E01: the top of the Chrome Web Store listing); any Bread Wallet screen that opens as a full page in a tab | Chrome's jigsaw menu and **Add extension** dialog; Bread Wallet's sidebar or popup |
| How | **Whole tab:** Chrome DevTools, device toolbar, width **1360**, DPR **1**. **Part of a tab:** OS screenshot at **150%** Windows display scaling, cropped to the part that matters | OS screenshot at **200%** Windows display scaling, cropped tight to the surface |
| Capture width | **Whole tab:** exactly **1360px**. **Part of a tab:** **1360–2040px** | whatever the surface comes to at 2x, **520–1200px** (floor lowered 2026-09-18 and 2026-09-23, see below) |
| Shown at | 680px — the full column, identical for every one | half the capture, so it appears at life size — the `'narrow'` tag is what tells the page to halve it |

**Why 1360 at DPR 1 and not 680 at DPR 2.** Both give 1360 device pixels, which is what the 2x rule
needs. But a page laid out for a 680px viewport is the site's *narrow* layout — the Chrome Web Store at
680px is not the listing anyone sees on a desktop. 1360 CSS pixels is a desktop viewport, so the capture
shows the desktop layout, and the 1360 device pixels still land exactly 2x on a 680px render.

**Part of a tab, and why 1360–2040.** When only one region of a page matters, crop to it instead of
shooting the whole tab — E01 shows the top of the listing, where the icon, the name **Bread Wallet by
Miden** and **Add to Chrome** sit together. Take it with the OS screenshot tool at 150%, the scaling this
run's display already uses. Every file under 1360px is under 2x on the 680px column, so that is the floor
— at 150% it means a region at least about 910 CSS px wide. 2040px at 150% is 1360 CSS px of page, as
much as a whole-tab capture holds, so that is the ceiling: any wider and the page shows smaller than a
whole tab does. A region that wide should be a whole-tab capture instead.

A tab-width surface gets one fixed width because you choose it: a page reflows to whatever viewport is
set, so there is no reason for two of them to differ. A narrow surface cannot — a menu is the size it
is, and stretching it to 1360px would show it at twice life size, which looks crude beside the real
thing. Forcing both into a single width is what would look wrong here, not the two categories.

### How small a surface can still clear the floor

At 200% scaling a surface W CSS pixels wide captures at 2W, so the **560px floor needs a surface at
least 280 CSS pixels wide**. Everything in this run clears that:

| Surface | Roughly, CSS px | At 200% | Floor |
|---|---|---|---|
| Chrome's jigsaw menu (E02) | 310–370 | 620–740 | clears 560 |
| Chrome's **Add extension** dialog (E01a) | ~400 | ~800 | clears 560 |
| Bread Wallet's sidebar | ~400 | ~800 | clears 560 |

The floor is 560 and not 800 for exactly this reason: the jigsaw menu is the smallest thing in the run
and lands near 620 at 200%, so an 800px floor would have made E02 impossible to shoot to spec. 560 is
still high enough to catch the mistake it exists to catch — the same menu captured at 1x lands near
310, and even a 400px dialog at 1x lands at 400, both well under it.

If a surface ever comes out under 560, raise Windows scaling past 200% for that shot rather than
upscaling the file afterwards.

**Floor lowered to 540 (2026-09-18).** Ivan captures Bread Wallet's sidebar at 150% scaling, where it
comes to about 547px (E07, E08). 540 still catches a 1x capture: the menus, dialogs and sidebar land
between 310 and 435 at 1x.

**Floor lowered to 520 (2026-09-23).** The Guardian switch captures E19 to E23 came to 528–530px at the
same 150% scaling. 520 still catches a 1x capture.

**Each position below is pre-tagged A or B.** The pattern is simple: everything before the wallet opens
is onboarding in a browser tab, so it is A; everything inside the running wallet is the sidebar, so it
is B. A few are marked **you decide** where the step text does not settle it — each says what to look
at. If a pre-tagged one turns out wrong when you see it, the tag is a starting point, not a ruling.

### The rest of the rules

- **Height: free, up to 1.3× the width.** Content decides how tall a screen is. Past that the image
  dominates the article on a phone, where it already runs the full width — split it into two captures.
- **Format: PNG.** Lossless, and UI is flat colour so it compresses well: a 1786px capture came to 160 KB.
  Not WebP — the test suite's PNG reader would need extending, for no saving worth having at these sizes.
- **Ceiling: 400 KB a file.** Nothing captured so far is close. Each article loads only its own images,
  lazily, so the run's total is not what any reader pays.
- **Never upscale to reach a width.** An enlarged small capture is visibly soft, which is worse than
  showing it small.

### Annotation

Read off the first three captures, so every later one matches without eyeballing it:

- **Colour:** `#E61B1B` — rgb(230, 27, 27)
- **Stroke:** **3px on screen**, the same on all four edges. Set it from the capture's width: **capture
  width × 3 ÷ 680**, rounded. A 1360px capture takes **6px**; E01, at 1783px, takes **8px**. A
  narrow-surface capture is shown at half its width, so it takes **6px** whatever its width.
- **Corners:** square, no radius
- **Drawn last**, on the final image at its capture size, so it scales down with everything else to 3px

**Only the Chrome install screenshots (E01, E01a, E02) get a box** — Ivan, 2026-09-17. Screenshots of
Bread Wallet's own screens carry none. Nothing is drawn on a delivered capture without Ivan asking.

### If a capture misses the spec

`content.test.ts` fails the build and names the file and the number it found: a column-width capture
outside 1360–2040px, a narrow-surface capture outside 520–1200px, any image taller than 1.3× its width, or
any file over 400 KB. The test cannot tell a whole tab from part of one, so a whole-tab capture that is
not exactly 1360px, or a stroke that is not 3px on screen, is still yours to check.

## Before you start

- Confirm **Settings** shows the version for the run you are doing — **1.16.1** for the extension; for
  the mobile run, read it and record it in the table above (Q1 at the end).
- From §7: never show a real recovery phrase, password, or full address — use a throwaway test wallet; crop
  to the relevant control; keep one device and one theme for each platform.
- Keep the throwaway wallet's recovery phrase (E04) and its encrypted wallet file (E12) until both runs are
  done: the restore flows need them.
- The order comes from the articles' steps, not from the live wallet. Where the real flow differs, follow
  the wallet and keep the position IDs, so every capture still lands in its place.
- The labels to read (L1–L7, the seven conflicts under Verify against wallet build in `tasks/todo.md`) and
  the checks (Q1–Q3) are marked where they come up. Write the answers into the two tables at the end.
- **Each capture is two steps: save the file, then register its size.** Save into
  `src/help-center/assets/screenshots/`, then add the one line printed under each position to
  `SCREENSHOT_SIZES`, filling in the file's own width and height in pixels. The size is written down
  because the browser needs it before the image arrives; without it the page reflows under the reader as
  each screenshot loads, which is worst on a phone. Nothing else needs changing — the renderer already
  takes a screenshot inside a step.
- If you forget the line, the build stops and names the file and the exact shape to add, so a missing
  entry cannot ship. If you get the numbers wrong, `content.test.ts` fails and prints the file's real
  size. Neither is something to guard against by hand.
- Put the image into the article on its own line in the step's block, indented under the step:
  `![alt text](E01-install-web-store.png)`. Alt text is required. Mirror the same line into
  `content-source/` or the fidelity test fails.

## Extension run: Chrome, 20 positions

### A. Install

#### E01 · How to install Bread Wallet · Ext · step 2
- **Must show:** the Chrome Web Store listing for **Bread Wallet by Miden**, with **Add to Chrome**.
- The article's Chrome link is correct and live — it points at
  `bread-wallet-by-miden/coajhopfooegmaifelglfboehacldcbo`, so open it from the article. (This position
  once warned the link was dead; that was fixed before the run began.)
- **Framing (Ivan, 2026-09-17):** the top of the listing, not the whole page — the icon, the name, the
  rating and **Add to Chrome**. This replaces the earlier whole-page framing.
- **Save as:** `E01-install-web-store.png`
- **Capture as:** **A · part of a tab** — OS screenshot at 150% scaling, cropped to the top of the listing
- **Retaken 2026-12-08:** Ivan's own screenshot of the live listing (the new icon, 4.5 from 8 ratings, 3,000
  users), 1782 × 325, not resized; 8px box on **Add to Chrome**, drawn to the Annotation spec.
- **Captured:** 1783 × 363, 8px box. The 8px is Ivan's 6px box thickened inward by 2px, so its outer
  edge is where he drew it.
- **Then register:** `'E01-install-web-store.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### E01a · How to install Bread Wallet · Ext · step 3
- **Must show:** Chrome's confirmation dialog, **Add "Bread Wallet by Miden"?**, with **Add extension**.
- Added 2026-09-16 on Ivan's call, after the capture run began: §7 had no position for step 3. It is a
  33rd position, not a renumbering — E02 onwards keep the IDs this sheet already gave them.
- **Save as:** `E01a-install-add-extension.png`
- **Retaken 2026-12-08, automated:** Chrome 158, the new icon. 870 × 486 at 200%, shown at 435 × 243 as
  before. Taken by the capture skill's `store` command, no person needed: a throwaway Chrome profile drawing its
  own UI at 200% (`--force-device-scale-factor=2`, Windows scaling untouched) opens the Web Store listing and
  presses **Add to Chrome**; the dialog's own window is drawn into a picture (PrintWindow), never the screen;
  **Cancel** is pressed and the run checks nothing was installed. Cropped 13 × 11px inside the dialog's
  896 × 508 body, past its rounded corners, cutting off only background. Focus is taken off the dialog first,
  as a screenshot tool does, so **Cancel** shows no focus ring and the 6px box (the narrow-surface stroke)
  on **Add extension** sits 4px clear of the button and 6px clear of **Cancel**. Replaces Ivan's 150%
  screenshot of the same day, which showed at 330px and failed the narrow-capture check. Command:
  `capture.sh store -Out E01a-install-add-extension -Size 870x486 -Box 6 -Gap 4 -Inactive`.
- **Captured 2026-09-17:** 870 × 486 at 200%, shown at 435 × 243. The box is 8px, so 4px on screen, and
  **Cancel** shows Chrome's focus ring; Ivan accepted both.
- **Capture as:** **B · narrow surface** — the `store` command above (until 2026-12-08: OS screenshot at 200% scaling, cropped tight)
- **Then register:** `'E01a-install-add-extension.png': [width, height, 'narrow'],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### E02 · How to install Bread Wallet · Ext · step after 3
- **Must show:** Chrome's **Extensions** menu, open, with the **pin icon** beside Bread Wallet — taken
  before pinning, so the pin is the plain one the reader will see.
- **The toolbar and jigsaw icon are optional** (Ivan, 2026-09-17): the step text already says where the
  menu opens from, and MetaMask's own help shows the menu alone.
- **Save as:** `E02-install-pin.png`
- **Captured 2026-09-17:** 616 × 300 at 200%, the menu alone, before pinning; shown at 308 × 150. The box is
  8px, so 4px on screen; Ivan accepted it.
- **Capture as:** **B · narrow surface** — OS screenshot at 200% scaling, cropped tight
- **Then register:** `'E02-install-pin.png': [width, height, 'narrow'],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

### B. Create a wallet

The wallet's onboarding changed before this position was shot: there is no longer a back-up page or a
Guardian-or-Fully-private choice while creating a wallet, and the article's steps were rewritten to
match (Ivan, 2026-09-17). E03 to E06 keep their numbers but now show the new screens, and E06a is a
34th position for the last one. All five were taken at 150% and are tagged narrow, so they show at
half their width: about three-quarters of life size, which Ivan accepted. They carry **no box**:
boxes are for the Chrome install screenshots only (Ivan, 2026-09-17, after boxes were added here
without asking and looked messy). Only the empty space below the content was cropped, to meet the
height rule; every remaining pixel is the file as delivered.

#### E03 · How do I create a Bread Wallet? · Ext · step 1
- **Shows:** **Welcome to Bread!**, with **Get started**.
- **File:** `E03-create-get-started.png`, 820 × 903, narrow

#### E04 · How do I create a Bread Wallet? · Ext · step 2
- **Shows:** the Miden Testnet notice (*You are using Bread on Miden Testnet*), with **I understand**. The article calls it the Acknowledgment Screen page, by Ivan's choice. Retaken once to lose
  the mouse pointer.
- **File:** `E04-create-testnet-notice.png`, 817 × 991, narrow

#### E05 · How do I create a Bread Wallet? · Ext · step 3
- **Shows:** **Create password**, fields masked.
- **File:** `E05-create-password.png`, 824 × 879, narrow

#### E06 · How do I create a Bread Wallet? · Ext · step 4
- **Shows:** **Choose your Guardian**, with the four operators.
- **File:** `E06-create-guardian.png`, 819 × 953, narrow

#### E06a · How do I create a Bread Wallet? · Ext · step 5
- **Shows:** **Your Wallet is ready!**, with **Open wallet**.
- **File:** `E06a-create-wallet-ready.png`, 821 × 582, narrow

### C. Fund the wallet

The article's extension steps were rewritten by Ivan on 2026-09-18 to match build 1.16.1: there is no
**Faucet** button or **Go to faucet** page in the extension; funding is the **Fund your wallet** card on
Home (**Fund now**), tracked on **Activity**. Both captures are used exactly as Ivan took them, at 150%,
uncropped, so they are exempt from the height ceiling in `content.test.ts` by name.

#### E07 · How to fund your Bread Wallet? · Ext · step 2
- **Shows:** Home, with the **Fund your wallet** card. Ivan's own red box on the card.
- **File:** `E07-fund-homepage.png`, 547 × 909, narrow

#### E08 · How to fund your Bread Wallet? · Ext · step 5
- **Shows:** **Activity**, with a **Faucet Request** of 100 MIDEN, **Confirmed**.
- **File:** `E08-fund-activity.png`, 549 × 1305, narrow

### D. Find a token contract address

**On hold (2026-09-18):** the article is hidden by Ivan's call; Token Information is not visible in the
wallet at the moment. Skip this section until the article is published again.

Token Information needs a token in the wallet; the faucet request in C should provide one once it arrives.

#### E09 · How to find a token contract address in Bread Wallet? · Ext · step 2
- **Must show:** the Token Information section, with the copy icon.
- **Save as:** `E09-token-information.png`
- **Capture as:** **B · narrow surface** — OS screenshot at 200% scaling, cropped tight
- **Then register:** `'E09-token-information.png': [width, height, 'narrow'],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

### E. Download the encrypted file

#### E10 · How to download the encrypted file? · Ext · step 2
- **Must show:** Settings, open at **Security**.
- **Save as:** `E10-download-security.png`
- **Capture as:** **B · narrow surface** — OS screenshot at 200% scaling, cropped tight
- **Then register:** `'E10-download-security.png': [width, height, 'narrow'],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### E11 · How to download the encrypted file? · Ext · step 3
- **Must show:** the **Encrypted Wallet File** option.
- **Save as:** `E11-download-option.png`
- **Capture as:** **B · narrow surface** — OS screenshot at 200% scaling, cropped tight
- **Then register:** `'E11-download-option.png': [width, height, 'narrow'],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### E12 · How to download the encrypted file? · Ext · step 6
- **Must show:** the download complete screen, with **Done**.
- **Save as:** `E12-download-done.png`
- **Capture as:** **B · narrow surface** — OS screenshot at 200% scaling, cropped tight
- **Then register:** `'E12-download-done.png': [width, height, 'narrow'],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

### F. Restore with a recovery phrase

The restore flow changed like the create flow did: **Recover your account**, the Miden Testnet notice,
the recovery phrase, Create password, the account recovery page, then **Your Wallet is ready!**, after
which the wallet rotates the everyday key before the sidebar opens. There is no import-type page, and
the steps are Brian's (PR #21). E13 to E16 keep their numbers but show the new screens; E15a, E16a and
E16b are new positions (Ivan, 2026-09-23). The six onboarding captures were taken at 150% and are
tagged narrow; the key-rotation screen is part of a tab and fills the column. They carry **no box**.
Only the empty space below the content was cropped, 64px left under it as in section B (61px for E14,
to meet the height rule); every remaining pixel is the file as delivered. E16 is shown whole rather
than split, past the height ceiling, by Ivan's call (2026-09-23).

#### E13 · How do I restore my wallet with a recovery phrase? · Ext · step 1
- **Shows:** **Welcome to Bread!**, with **Recover your account**.
- **File:** `E13-restore-welcome.png`, 789 × 902, narrow

#### E14 · How do I restore my wallet with a recovery phrase? · Ext · step 2
- **Shows:** the Miden Testnet notice, with **I understand**. Q2 answered: there is no import-type page,
  so encrypted-file import is not offered; E17 and E18 are skipped.
- **File:** `E14-restore-testnet-notice.png`, 764 × 993, narrow

#### E15 · How do I restore my wallet with a recovery phrase? · Ext · step 3
- **Shows:** **Import Wallet**, the twelve numbered boxes blurred.
- **File:** `E15-restore-phrase-boxes.png`, 820 × 813, narrow

#### E15a · How do I restore my wallet with a recovery phrase? · Ext · step 4
- **Shows:** **Create password**, fields masked.
- **File:** `E15a-restore-password.png`, 825 × 849, narrow

#### E16 · How do I restore my wallet with a recovery phrase? · Ext · step 5
- **Shows:** *How would you like to recover this wallet?*, with the four Guardian operators,
  **Import public account**, and **Continue**. Used as delivered, not cropped.
- **File:** `E16-restore-recovery-choice.png`, 820 × 1284, narrow, full height by Ivan

#### E16a · How do I restore my wallet with a recovery phrase? · Ext · step 6
- **Shows:** **Your Wallet is ready!**, with **Open wallet**. L1 answered: the button reads **Open wallet**.
- **File:** `E16a-restore-wallet-ready.png`, 820 × 871, narrow

#### E16b · How do I restore my wallet with a recovery phrase? · Ext · step 6
- **Shows:** the wallet rotating the everyday key after **Open wallet**, before the sidebar opens. The
  screen's own title uses the retired term, so the article and alt text say everyday key.
- **File:** `E16b-restore-everyday-key.png`, 1721 × 387

### G. Restore with an encrypted file

Only if Q2 is yes; otherwise skip to the Mobile run. Start fresh once more, then choose **I already have a
wallet** and the encrypted wallet file.

#### E17 · How to restore the wallet using an encrypted file? · Ext · step 2
- **Must show:** the import type page, with **Import with encrypted wallet file** selected.
- **Save as:** `E17-file-restore-import-type.png`
- **Capture as:** **A · fills a tab** — DevTools device toolbar, width 1360, DPR 1
- **Then register:** `'E17-file-restore-import-type.png': [1360, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### E18 · How to restore the wallet using an encrypted file? · Ext · step 3
- **Must show:** the import wallet page, with the drag-and-drop area and the password field empty or masked.
- **Read L7, Extension half:** finish the flow and read the label of its last button.
- **Save as:** `E18-file-restore-import-page.png`
- **Capture as:** **A · fills a tab** — DevTools device toolbar, width 1360, DPR 1
- **Then register:** `'E18-file-restore-import-page.png': [1360, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

### H. Switch Guardian operators (added 2026-09-23)

Ivan's steps for How do I switch Guardian operators?, with his five sidebar captures at 150%, tagged
narrow and used exactly as captured, like E07 and E08, so they are let past the height ceiling. E20
carries the box Ivan drew himself. Steps 2 and 3 were merged into one (Ivan, 2026-09-23). Steps 6 and 7 got their
captures on 2026-09-25 (E32 to E34), same pattern; step 7 carries two, processing then success.

- **E19** · step 1 · Home page, **Settings** lower right · `E19-guardian-home.png`, 530 × 1255
- **E20** · step 2 · Settings, **Guardian Settings** boxed · `E20-guardian-settings-menu.png`, 529 × 1248
- **E21** · step 3 · **Guardian Settings**, **Rotate Guardian** · `E21-guardian-settings.png`, 528 × 1245
- **E22** · step 4 · *Choose your Guardian*, **Continue** · `E22-guardian-choose.png`, 530 × 1249
- **E23** · step 5 · **Review rotation**, **Continue** · `E23-guardian-review.png`, 530 × 1246
- **E32** · step 6 · **Enter password**, **Continue** · `E32-guardian-password.png`, 534 × 1209
- **E33** · step 7 · **Processing**, **Hide** · `E33-guardian-processing.png`, 532 × 1268
- **E34** · step 7 · success page, **Done** · `E34-guardian-rotated.png`, 528 × 1282

### I. Accept a pending transfer (added 2026-09-24)

Ivan's four sidebar captures for How do I accept a pending transfer?, tagged narrow and used exactly as
captured, like E19 to E23, so they are let past the height ceiling. E24 and E27 are his clean retakes
without the pointer (2026-09-24). Step 4 (**Accept Transfer**) has no
capture of its own.

- **E24** · step 1 · **Activity**, **All** tab with a pending transfer · `E24-accept-activity.png`, 526 × 1150
- **E25** · step 2 · **Activity**, **Pending** tab · `E25-accept-pending-tab.png`, 530 × 1242
- **E26** · step 3 · Transfer card expanded, **From** and **Amount** · `E26-accept-transfer-card.png`, 529 × 1251
- **E27** · step 5 · **Received** tab, transfer marked **Confirmed** · `E27-accept-received-tab.png`, 593 × 1251

### J. Stuck on Consuming: Auto Consume (added 2026-09-24)

Ivan's two sidebar captures for My token is stuck on Consuming, tagged narrow and used exactly as
captured, like E19 to E27. Both carry the box Ivan drew. The old step 1 was split in two so each has
its capture (Ivan, 2026-09-24).

- **E28** · step 1 · Settings, **General** boxed · `E28-consume-settings-general.png`, 529 × 1246
- **E29** · step 2 · General, **Auto Consume MIDEN notes** boxed · `E29-consume-auto-consume.png`, 529 × 1228

### K. Accepting a transfer fails (added 2026-09-24)

Ivan's two sidebar captures for What should I do if accepting a transfer fails?, tagged narrow and used
exactly as captured, like E19 to E29. Step 3 (**Retry**) has no capture of its own.

- **E30** · step 1 · **Activity**, **All** tab, a transfer showing **Retry** · `E30-accept-fails-activity.png`, 533 × 1195
- **E31** · step 2 · **Activity**, **Pending** tab, **Retry** · `E31-accept-fails-pending-tab.png`, 531 × 1197

### L. Earn (added 2026-10-06)

Twelve sidebar captures for the Earn articles, taken on wallet 1.16.2 (Chrome Web Store build, Miden
Testnet, vault **Dummy Lending**) with the automated method of the 1.16.2 retake: 540 x 1287 each,
tagged narrow and used exactly as captured, like E19 to E34. No boxes. E44 is not used.

- **E35** · deposit step 1 · **Earn** tab, no positions, **Featured Vaults** · `E35-earn-tab.png`
- **E36** · deposit step 2 · vault page, **Deposit** · `E36-earn-vault.png`
- **E37** · deposit step 3 · **Deposit Amount**, 10 entered · `E37-earn-deposit-amount.png`
- **E38** · deposit step 4 · deposit review, **Open position** · `E38-earn-deposit-review.png`
- **E39** · deposit step 5 · **Generating Transaction** · `E39-earn-deposit-generating.png`
- **E40** · deposit step 6 · **You're Earning!** · `E40-earn-deposit-success.png`
- **E41** · position step 1 · **Earn** tab with a position · `E41-earn-tab-position.png`
- **E42** · position step 2 · position page, **Deposit more** and **Withdraw** · `E42-earn-position.png`
- **E43** · withdraw step 3 · withdrawal review, **Withdraw** · `E43-earn-withdraw-review.png`
- **E45** · withdraw step 4 · **Withdrawal Started!** · `E45-earn-withdraw-started.png`
- **E46** · withdraw step 5 · **Activity**, **Withdraw from Earn**, **Redeeming** · `E46-earn-withdraw-activity.png`.
  To be retaken: the capture also shows the returning transfer as MIDEN with **Retry**, which is what
  testnet did on the day and not what the article describes.
- **E47** · failure step 1 · **Transaction Failed** for a deposit · `E47-earn-deposit-failed.png`

### M. Settings (added 2026-10-09)

Eighteen sidebar captures for the Settings FAQs (articles 52 to 58), taken on wallet 1.17.1 (Chrome
Web Store build, Miden Testnet) with the automated method of the 1.16.2 retake: 540 x 1287 each, tagged
narrow and used exactly as captured, like E19 to E47. No boxes. They were taken while the screens were
being read for the text, and Ivan cleared them for use on 2026-10-09.

- **E48** · remove phrase step 1 · **Settings**, **Recovery Phrase** under **Security** · `E48-settings-menu.png`
- **E49** · remove phrase step 2 · **Recovery Phrase** page, both rows · `E49-recovery-phrase-menu.png`
- **E50** · remove phrase step 3 · **Verify recovery phrase**, phrase covered, **Continue** · `E50-remove-phrase-verify.png`
- **E51** · view phrase step 3 · **Recovery Phrase**, phrase covered, **View** · `E51-reveal-phrase-notice.png`
- **E52** · reveal keys step 3 · **Reveal Private Key**, the warning and the password field · `E52-reveal-keys-warning.png`
- **E53** · rotate step 2 · **Keys**, **Rotate everyday key** · `E53-keys.png`
- **E54** · rotate step 3 · **Keys**, **Confirm rotation** · `E54-rotate-confirm.png`
- **E55** · rotate step 4 · **Generating Transaction** · `E55-rotate-generating.png`
- **E56** · rotate step 5 · **Transaction Complete!**, **Network Fee** 0.000133 USDCX · `E56-rotate-complete.png`
- **E57** · limit step 1 · **Spending limits**, **No limit set** · `E57-spending-limits.png`
- **E58** · limit step 2 · **Spending limits**, **$500** selected, **Save** · `E58-spending-limit-preset.png`
- **E59** · limit step 4 · **Current limit: $500 a day** · `E59-spending-limit-saved.png`
- **E60** · dApps step 2 · **Authorized DApps**, **DApps Interaction** on · `E60-authorized-dapps.png`
- **E61** · contact step 1 · **Address Book**, no contacts, **New contact** · `E61-address-book.png`
- **E62** · contact step 3 · **New contact**, empty **Address** and **Name** · `E62-new-contact.png`
- **E63** · contact, second list, step 1 · **Address Book** with a saved contact · `E63-address-book-contact.png`
- **E64** · contact, second list, step 3 · **Edit contact** · `E64-edit-contact.png`
- **E65** · contact, second list, step 4 · **Delete contact** message · `E65-delete-contact-confirm.png`

Not captured: the uncovered recovery phrase and keys (never captured), the last two screens of removing
the phrase, a connected dApp, and the contact's own page, which shows a full address.

## Mobile run: phone, 14 positions

### Phone capture spec (set 2026-09-24, Ivan)

Phone captures sit on each article's **Mobile** tab and must look like the same set as the sidebar
captures (E19 onward) on the **Extension** tab.

- **Take:** the phone's own screenshot, full screen, of the screen the step names. Send it as it is.
- **Prepared before it lands** (the agent does this and shows Ivan the result before committing):
  - crop off the status bar (time, battery, signal) and the home indicator, so no device chrome
    shows, like the sidebar captures;
  - scale to **530px wide**, the width of the sidebar set, so both tabs show their screenshots at the
    same size (about 265px) and it stays at 2x;
  - mask all but a few characters of any address.
- **Register:** tagged `'narrow'` in `SCREENSHOT_SIZES` and shown full height like E19 onward, so each
  is added to `FULL_HEIGHT_BY_IVAN` in `content.test.ts`.
- **Box:** red, drawn by Ivan as on E20, where a step needs one.
- **Text first:** before capturing, check each screen against the article's Mobile text. If the phone now
  matches the Extension steps, report it instead: the Mobile text may be stale, and a proposed fix goes to
  Ivan as ORIGINAL → PROPOSED before any capture is placed.

### A. Install

#### M01 · How to install Bread Wallet · Mob · step 2
- **Must show:** the App Store listing, with **Get**.
- §7 names the App Store, so on an Android phone this is the one position that needs an iPhone.
- **Save as:** `M01-install-app-store.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M01-install-app-store.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`
- **Retaken (2026-12-08):** Ivan's iPhone screenshot of the listing with **Get**, the box redrawn to the spec, 540 × 869.
- **Done (2026-09-24):** Ivan's App Store capture in light mode with his box on **Get** (get2.jpg), scaled to 530 × 888. iOS only by his
  call: a side-by-side iOS + Android image was previewed and was too small to read on a phone.

### B. Create a wallet

#### M02 · How do I create a Bread Wallet? · Mob · step 1
- **Must show:** the **Welcome to Bread!** screen, with both of its options.
- **Read L7, Mobile half:** the exact label of the create button.
- **Save as:** `M02-create-welcome.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M02-create-welcome.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M03 · How do I create a Bread Wallet? · Mob · step 2
- **Must show:** the screen for choosing how to protect the wallet, with the biometric option.
- **Save as:** `M03-create-protect.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M03-create-protect.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M04 · How do I create a Bread Wallet? · Mob · step 5
- **Must show:** the Guardian choice.
- **Read L2 and L5:** on the screen after it, its exact title and the label of the button that opens the
  wallet.
- **Save as:** `M04-create-guardian.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M04-create-guardian.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

**Done (2026-09-24):** the Mobile steps were rewritten against v1.16.1 and carry seven light-mode iPhone
captures, 530px wide, one per step: M02 Welcome, M02a testnet notice, M03 protect, M03a Face ID prompt,
M03b Confirmed!, M04 Choose your Guardian, M04a Your Wallet is ready! (IMG_0131–IMG_0137).

### C. Fund the wallet

**Done (2026-09-24):** the phone now matches the Extension flow (v1.16.1: the **Fund your wallet** card on
Home, `HomePrompts.tsx:64-67`), so the Mobile steps were rewritten and M05–M07 redefined: M05 Home with
**Fund your wallet**, M06 **Wallet funded**, M07 **Activity** with the confirmed Faucet Request (IMG_0138–IMG_0140,
light mode, 530px). The positions below describe the old Explore → Faucet flow and are superseded.

#### M05 · How to fund your Bread Wallet? · Mob · step 1
- **Must show:** the **Explore** tab.
- **Save as:** `M05-fund-explore.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M05-fund-explore.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M06 · How to fund your Bread Wallet? · Mob · step 2
- **Must show:** the **Faucet** card.
- **Save as:** `M06-fund-faucet-card.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M06-fund-faucet-card.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M07 · How to fund your Bread Wallet? · Mob · step 3–4
- **Must show:** the faucet page with the address, the amount, and the **Private** / **Public** choice. Mask
  all but a few characters of the address.
- **Save as:** `M07-fund-faucet-page.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M07-fund-faucet-page.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

### D. Find a token contract address

**On hold (2026-09-18):** the article is hidden by Ivan's call; Token Information is not visible in the
wallet at the moment. Skip this section until the article is published again.

#### M08 · How to find a token contract address in Bread Wallet? · Mob · step 1
- **Must show:** the homepage, with a token being selected.
- **Save as:** `M08-token-homepage.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M08-token-homepage.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M09 · How to find a token contract address in Bread Wallet? · Mob · step 2
- **Must show:** the Token Information section.
- **Save as:** `M09-token-information.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M09-token-information.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

### E. The encrypted file on Mobile

No screenshot here.

- **Check Q3 before starting fresh:** does Settings on the phone offer a way to export an encrypted wallet
  file? The app source has a mobile branch for it, and How to download the encrypted file? has Extension
  steps only. If it is there, note the menu path and each label on the way.

### F. Restore with a recovery phrase

Start fresh first: delete the app and install it again. The Mobile create flow shows no recovery phrase, so
use the one from E04.

**Done (2026-09-24):** the Mobile steps were rewritten against v1.16.1: no import-type choice and no
Guardian list any more (the app finds the Guardian on **How would you like to recover this wallet?**), then
**Open wallet**, the phone's biometric check, and the everyday-key rotation. Placed: M10 Welcome, M10a testnet
notice, M12 Import Wallet (Ivan's capture with the words blurred, 469px source scaled to 530 × 747), M14 ready,
M14a rotation (639px source). Step 4 carries M13, the recovery-method screen with the Guardian it found; step 6 has none by Ivan's
call, like create-a-wallet step 8. The positions below are superseded where they differ.

#### M10 · How do I restore my wallet with a recovery phrase? · Mob · step 1
- **Must show:** the **Welcome to Bread!** screen, with **Recover your account**.
- **Save as:** `M10-restore-welcome.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M10-restore-welcome.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M11 · How do I restore my wallet with a recovery phrase? · Mob · step 2
- **Must show:** the import type choice.
- **Save as:** `M11-restore-import-type.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M11-restore-import-type.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M12 · How do I restore my wallet with a recovery phrase? · Mob · step 3
- **Must show:** the recovery-phrase entry, with the words blurred or replaced by sample words.
- **Save as:** `M12-restore-phrase.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M12-restore-phrase.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M13 · How do I restore my wallet with a recovery phrase? · Mob · step 4
- **Must show:** the Guardian operator list, with every operator and region visible.
- **Save as:** `M13-restore-operators.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M13-restore-operators.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

#### M14 · How do I restore my wallet with a recovery phrase? · Mob · step 5
- **Must show:** the ready screen at the end of the restore.
- **Read L2 and L6:** its exact title and the label of the button that opens the wallet.
- **Save as:** `M14-restore-ready.png`
- **Capture as:** phone, see *Phone capture spec* above
- **Then register:** `'M14-restore-ready.png': [width, height],` in `SCREENSHOT_SIZES`, `src/help-center/content.ts`

## Answers

The seven conflicts, in the order of the Verify against wallet build table in `tasks/todo.md`. `02:23` is
line 23 of the article file starting `02-`.

| | Label as written | Where | Read at | The screen shows |
| --- | --- | --- | --- | --- |
| L1 | `Open Wallet` | `02:23` (x2), `09:23` | Extension, after E06 and after E16 | |
| L2 | `Open wallet` | `02:47`, `09:49` | Mobile, after M04 and at M14 | |
| L3 | `Create a new wallet` | `09:18`, `10:18` | Extension, E03 and E13 | |
| L4 | `Create new wallet` | `02:11`, `02:15` | Extension, E03 and E13 | |
| L5 | `Your Wallet is ready` | `02:46` | Mobile, after M04 | |
| L6 | `Your Wallet is ready!` | `09:49` | Mobile, M14 | |
| L7 | `Get started` | `02:27`, `02:33` (mobile), `10:22` (extension) | Mobile, M02; Extension, end of G | |

If G could not be run, leave the Extension half of L7 blank.

| | Check | Answer |
| --- | --- | --- |
| Q1 | Settings version — extension (expect 1.16.1); phone (record it, mobile run) | |
| Q2 | At E14, the import type page offers an encrypted wallet file | |
| Q3 | Settings on the phone offers an encrypted wallet file export: menu path and labels | |
