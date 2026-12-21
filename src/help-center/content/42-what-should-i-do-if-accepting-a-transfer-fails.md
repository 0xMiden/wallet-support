---
id: what-should-i-do-if-accepting-a-transfer-fails
title: What should I do if accepting a transfer fails?
mainCategory: troubleshooting
subcategory: common-issues-and-support
platforms: [extension-desktop, mobile]
---

If accepting a transfer fails, the transfer stays in your **Activity** list and its **Accept Transfer** button changes to a **Retry** button.

**Steps:**

1. Open Bread and select **Activity** (the pulse-line icon).

   ![Bread Wallet's Activity page, with a transfer showing the Retry button](E30-accept-fails-activity.png)

2. Select the **Pending** tab and find the transfer card that shows a **Retry** button.

   ![Bread Wallet's Activity page, with the Pending tab selected and the Retry button](E31-accept-fails-pending-tab.png)

3. Let the wallet sync and check the transfer status and your balance. A failed or interrupted screen does not prove that nothing reached the network. Wait while an acceptance is still processing.
4. If the card shows **Claim queued**, Bread will retry by itself, so wait. If the expanded card says **The wallet tries again after** a time, Bread will try again by itself then. If it shows **Copy error details**, select it and paste the text into your support report. Select **Retry** only when those checks confirm the acceptance failed. If the outcome is uncertain, contact [support](/feedback) before trying again. If the card shows **You can retry after** a time, Guardian is holding the transaction, and **Retry** works once that countdown ends.

If the expanded card shows an expiration date, accept the transfer before then. After that date, a recallable transfer can be reclaimed by the sender; after expiry, a USDCX transfer may return to the sender automatically if it is worth more than its network fee and they have **Auto-accept USDCX transfers** on. If the card shows **Accept Transfer** rather than **Retry**, it is a pending transfer awaiting acceptance.

If it keeps failing, see [*My transfer is stuck on Accepting stage*](#common-issues-and-support/my-token-is-stuck-on-consuming-receiver-address), or report it to our [**SUPPORT**](/feedback).

To learn how accepting works, see [*How do I accept a pending transfer?*](#activity-and-transaction-status/how-do-i-accept-a-pending-transfer).
