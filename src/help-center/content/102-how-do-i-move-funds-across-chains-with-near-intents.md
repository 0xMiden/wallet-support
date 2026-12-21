---
id: how-do-i-move-funds-across-chains-with-near-intents
title: How do I move funds across chains with NEAR Intents?
mainCategory: cross-chain
subcategory: moving-across-chains
platforms: [extension-desktop, mobile]
---

On Mainnet, you can move funds between Miden and another blockchain with NEAR Intents. Start from **Receive** to bring funds in, or from **Send** to send them out. Bread offers it only for some tokens and networks.

- To bring funds into Bread, open **Receive**, select **Cross-chain**, then **Deposit from another chain**. You don't need to connect a wallet. If you connected one before, Bread opens **Enter amount** instead: select your wallet address next to it, then **Deposit from another chain**. Choose the token and the network you're sending from, enter the amount and your **Refund address** on that network, then select **Review**. Check what you'll receive, then select **Show deposit address**, or on a phone slide **Slide to show deposit address**. From your other wallet, send exactly the **Deposit amount** to the address under **To this address**, on that network, before the address expires. If Bread shows a **Memo**, include it, or the deposit can be lost. If you turned on **Deposit without connecting a wallet** in **Advanced Settings**, Bread opens a different page instead; turn that setting off to follow these steps, or see [*How do I add funds without connecting a wallet?*](#moving-across-chains/how-do-i-add-funds-without-connecting-a-wallet)
- To send funds out of Bread, enter the address in **Send**. If Bread asks you to select a network, choose the network you're sending to. For a Solana, Bitcoin or NEAR address, Bread selects the network for you. After you enter the amount, look for **NEAR Intents** under **Choose a route**. It appears only on networks it serves.

Check the quoted amount and destination before confirming. If Bread says the amount is too small, or that there isn't enough liquidity for it, change the amount. When you send, if Bread says the quote changed or expired, review the new quote, then confirm again. If you're already waiting, check the transfer in **Activity** before trying again. A deposit shows **Waiting for deposit** until your funds reach its address. If the address expires first, it shows **Expired**: start a new deposit to get a new address. A refunded transfer shows **Failed**. If a transfer is refunded, a send from Bread goes back to your Miden account, and a deposit into Bread goes back to the **Refund address** you entered. See [*What should I check if a bridge deposit or withdrawal is delayed?*](#common-issues-and-support/what-should-i-check-if-a-bridge-deposit-or-withdrawal-is-delayed).
