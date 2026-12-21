---
id: how-do-i-send-funds-from-bread-to-another-blockchain
title: How do I send funds from Bread to another blockchain?
mainCategory: cross-chain
subcategory: moving-across-chains
platforms: [extension-desktop, mobile]
---

<!-- platform: extension-desktop -->

These steps send USDCx from Bread to your MetaMask wallet on [Miden Bridge](https://bridge.miden.xyz/). It arrives in MetaMask as USDC.

1. Go to [Miden Bridge](https://bridge.miden.xyz/), connect MetaMask and Bread as in steps 2 to 5 of [*How to add funds into Bread?*](#setup-and-basic-use/how-to-fund-your-bread-wallet), and select **Withdraw**.
2. Next to **To**, choose where you want to receive the USDC: **Arc**, **Ethereum**, **Base** or **Arbitrum**. You can also choose **Polygon**, **Solana** or **NEAR**, but they use a different route, so the fees differ. You can't send USDCx to **Robinhood** or **Bitcoin**. Enter the amount and select **Review transfer**.

   ![Miden Bridge's Withdraw tab, with the Select network list next to To](E69-send-out-withdraw.png)

3. Check **Estimated received** and the fees, then select **Confirm in wallet**. Burning USDCx can't be reversed, and the final Circle fee can change after the burn. Keep some USDCx for the Miden network fee.

   ![Miden Bridge's Review transfer window for a withdrawal, with Estimated received and the Confirm in wallet button](E69a-send-out-review.png)

4. Bread opens **Confirm Transaction**. Check the amount under **You pay**, marked **Leaves your account**, and the **Network Fee**, then select **Confirm**.

   ![Bread's Confirm Transaction window for bridge.miden.xyz, with You pay marked Leaves your account and the Network Fee](E69b-send-out-confirm.png)

5. The bridge follows the withdrawal step by step, up to **USDC payout confirmed**. Then check MetaMask for the USDC. If it doesn't arrive, see [*My USDC or USDCX bridge transfer hasn't arrived. Who can help?*](#common-issues-and-support/my-usdc-or-usdcx-bridge-transfer-has-not-arrived)

   ![Miden Bridge's transfer card, marked Complete, with every step ticked up to USDC payout confirmed](E70-send-out-submitted.png)

<!-- platform: mobile -->

These steps send USDCX from Bread to your MetaMask wallet. It arrives in MetaMask as USDC.

1. Tap **Send**. Under **Send to**, paste your MetaMask address, or pick it from **Recent** or **Address Book**.

   ![Bread's Send to page, with Paste, Address Book, the QR code button and the Recent list](M15-send-out-send-to.png)

2. Tap the network button under the address, which reads **Select network** until you choose one, and choose where you want to receive the funds: **Ethereum**, **Base**, **Arbitrum One** or **Arc**. The list also shows **Polygon** and **Robinhood Chain**, which Circle's route doesn't serve. Then tap **Continue**.

   ![Bread's Send to page, with a saved MetaMask contact and Ethereum chosen as the network](M15a-send-out-network.png)

   ![Bread's Select network list, with Ethereum, Base, Arbitrum One, Arc, Polygon and Robinhood Chain](M15b-send-out-select-network.png)

3. Tap the token and choose **USDCX**.

   ![Bread's Select a token list, with Gamecoin, ETH, USDT and USDCX](M15c-send-out-select-token.png)

4. Enter the amount and tap **Continue**.

   ![Bread's Enter amount page, with 5 USDCX going to MetaMask on Ethereum](M15d-send-out-enter-amount.png)

5. Under **Choose a route**, check the **Circle fee** and **Estimated arrival**, then tap **Confirm**. If Bread offers more than one route, you can sort them by **Best Price** or **Fastest**. Circle's fee comes out of the amount you send, so you receive less than you send.

   ![Bread's Choose a route page, with the Circle xReserve route, the Circle fee and a NEAR Intents route](M16-send-out-choose-route.png)

6. On **Review Details**, check the address, **Network**, **Route**, **Minimum burn**, **Max network fee** and **Circle fee**, then tap **Send Payment**. Once it is sent, the transfer can't be reclaimed, so check the address carefully.

   ![Bread's Review Details page, with the network, route, fees and the Send Payment button](M16a-send-out-review.png)

7. While Bread shows **Generating Transaction**, you can tap **Hide**. Bread notifies you when it's done.

   ![Bread's Generating Transaction page, with its progress steps and the Hide button](M16b-send-out-generating.png)

8. When Bread is done, tap **View in Activities** to follow the transfer.

   ![Bread's You bridged page, with the amount, its Status and details, and the Done and View in Activities buttons](M17-send-out-burn-submitted.png)

9. In **Activity**, tap the transfer to open it. When its **Status** reads **Confirmed**, Circle reports the withdrawal as confirmed. When Circle also reports the payout transaction, **Receiving Tx** links to it. If it shows **Payout failed**, or the USDC doesn't arrive while it shows **Burn confirmed** or, after two hours, **Payout delayed**, see [*My USDC or USDCX bridge transfer hasn't arrived. Who can help?*](#common-issues-and-support/my-usdc-or-usdcx-bridge-transfer-has-not-arrived)

   ![Bread's Transaction page for the transfer, with the status Confirmed](M17a-send-out-confirmed.png)
