---
id: how-do-i-add-funds-without-connecting-a-wallet
title: How do I add funds without connecting a wallet?
mainCategory: cross-chain
subcategory: moving-across-chains
platforms: [extension-desktop, mobile]
---

On Mainnet, you can add funds from another blockchain without connecting a wallet. You send them to an address, and Bread moves them into your wallet. This is off unless you turn it on.

**Turn it on**

1. Open **Profile** (the person icon). Under **Developer**, select **Advanced Settings**.
2. Select **Deposit without connecting a wallet** so it's ticked.

**Add funds**

1. On **Home**, select **Deposit**. You can also open **Receive** and select **Cross-chain**. Bread opens **Deposit**.
2. Select the token to choose the token and the network you're sending from. Enter the amount.
3. Check **You receive**. Bread's fees come out of the amount you send. If there's more than one route, you can select **Change** next to **Route** to pick another. Then select **Review**.
4. Check the details on **Review deposit**. In the extension, select **Show deposit address**. In the app, slide **Slide to show deposit address**.
5. On **Deposit details**, select the amount to copy it. Under **To this address**, select **Copy**, or **QR code** to scan it with another device.
6. From the wallet that holds your funds, send exactly that amount of that token, on that network, to that address.
7. Bread shows **Waiting for your deposit**. You can leave this screen. When Bread sees your money, it shows **Deposit detected**. Keep Bread open until it starts bridging to Miden.
8. When Bread shows **Deposit arrived**, select **Done**.

**Good to know**

- Bread uses the same address for every deposit from this account, and it doesn't expire. It's not the same as the one-time address you get with NEAR Intents, which expires. If you choose **NEAR Intents** as the route, see [*How do I move funds across chains with NEAR Intents?*](#moving-across-chains/how-do-i-move-funds-across-chains-with-near-intents)
- Bread only looks for the token you chose, on the network you chose. It doesn't see anything else sent to this address.
- If less arrives than you entered, Bread asks you to send the rest, or to deposit what arrived instead.
- If you left the deposit screen, Bread can tell you **We see your deposit. Tap to follow it.** while it's open and unlocked, if you allowed notifications. If you closed Bread, open it again and select **Deposit received. Tap to finish.** on **Home**. Bread finishes the deposit while the deposit screen is open.
- If Bread still shows **Bridge in** after you turn the setting on, this way of depositing isn't available for your account right now.
- If Bread says **Over the deposit cap**, see [*What is the Partner Mainnet deposit limit?*](#moving-across-chains/what-is-the-partner-mainnet-deposit-limit)
