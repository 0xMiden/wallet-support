---
id: how-do-i-set-a-spending-limit
title: How do I set a spending limit?
mainCategory: manage-wallet
subcategory: security-and-recovery
platforms: [extension-desktop]
---

A spending limit caps how much your account can send in a day, measured in USD. When a transaction would go over it, the wallet stops and asks you to authenticate before it continues.

**Steps:**

1. Select **Profile** (the person icon), then select **Spending limits** under **Security**.

   ![Bread Wallet's Spending limits page, showing No limit set](E57-spending-limits.png)

2. Type an amount, or select one of the suggested limits: **$100**, **$500**, **$1,000** or **$5,000**.

   ![Bread Wallet's Spending limits page with $500 selected, and the Save button](E58-spending-limit-preset.png)

3. Select **Save**.
4. Enter your wallet password and select **Continue**.

   ![Bread Wallet's Spending limits page, showing Current limit: $500 a day](E59-spending-limit-saved.png)

The page then shows your limit, for example **Current limit: $500 a day**.

**Changing or removing a limit:**

- Lowering a limit saves straight away.
- Raising a limit asks for your password again.
- To remove the limit, clear the amount and select **Save**, then enter your password. The page shows **No limit set**.

**Good to know:**

- **Stored on this device.** Limits and spending history are kept only on this installation. Resetting app data or reinstalling the wallet removes them.
- **Priced assets only.** Assets the wallet cannot price are not covered by this USD limit. If Bread says **This transaction's value cannot be checked right now. Authenticate to send it anyway.**, it can't value the transaction, so the amount won't count toward your limit. Authenticate only if you still want to send it.
- **A local safety check.** The limit is not an on-chain restriction. Anyone with direct access to your keys can bypass it.

Your daily spending limit does not raise or replace the Partner Mainnet total wallet-balance cap. See [*What is the Partner Mainnet deposit limit?*](#moving-across-chains/what-is-the-partner-mainnet-deposit-limit)

Related: [*Do spending limits apply to Earn deposits?*](#earn/do-spending-limits-apply-to-earn-deposits)
