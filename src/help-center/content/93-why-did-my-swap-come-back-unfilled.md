---
id: why-did-my-swap-come-back-unfilled
title: Why did my swap come back unfilled?
mainCategory: swap
subcategory: swapping-tokens
platforms: [extension-desktop, mobile]
---

Bread places a swap order at the rate you reviewed. If there aren't enough tokens available at that rate, the order may fill in part or wait without a match. After you select **Review Swap**, check **Fill** to see whether Bread expects a full fill, a partial fill, or difficulty finding a match.

Bread returns any unfilled amount after the time you set in **Cancel if not filled within**, the next time Bread is open and unlocked. Until then, the order can still fill. This happens whether **Auto accept** is on or off. That switch, below **Cancel if not filled within** after you select **Review Swap**, is only about the tokens you get from the swap. With it on, Bread adds them to your balance by itself. With it off, you accept them yourself in **Activity**. **Returning funds** means the return is being processed. If **Solver** on the swap's page says **Not accepted by the solver. Returning funds**, the order was refused, so Bread is returning it before the time you set. On the swap's page in **Activity**, **Reclaimed** or **Partially filled, remainder reclaimed** means the unfilled part came back. The part that filled stays exchanged.

If you closed Bread, reopen it, let it sync, and check the order in **Activity** and both token balances. If the return stays stuck and the token coming back isn't USDCX, check that you have some USDCX for the network fee. If it's still stuck, use [Contact Support](/contact) with the swap's **Transaction ID**. If an order has already returned, you can get a fresh quote later or choose a longer window for a new order.
