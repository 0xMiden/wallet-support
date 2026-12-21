---
id: what-should-i-check-before-a-swap
title: What should I check before a Swap?
mainCategory: swap
subcategory: swapping-tokens
platforms: [extension-desktop, mobile]
---

Swap trades one token for another inside Miden. On Partner Mainnet you can swap these pairs, in either direction:

- USDCX and USDT
- ETH, WBTC, Wrapped SOL, NEAR, PAXG or WBNB, each with USDT or USDCX

Wrapped SOL can appear as **SOL** in the token picker. The token picker shows the current pairs. For the steps, see [*How do I swap tokens in Bread?*](#swapping-tokens/how-do-i-swap-tokens-in-bread)

Swap only works within Miden. To move tokens to or from another blockchain, see [*Which bridge networks and tokens can I use?*](#moving-across-chains/which-bridge-networks-and-tokens-can-i-use)

**Before you confirm**

After you choose **Review Swap**, check the heading, which shows what you pay and about how much you receive. Then check **Order type**, **Rate**, **Fill**, **Max network fee** and **Slippage**. **Private** is the default order type, which Bread describes as **Only you and the solver see this order**. For **Public**, it says **Anyone can see this order on chain**. Slippage is how far below the current rate your order may fill. The network fee is paid in USDCX, so keep some in your wallet.

**How a swap fills**

A swap is an order. If there isn't enough liquidity at the current price, Bread warns you that only part of it may fill right away. The rest waits until the time you set in **Cancel if not filled within**. Anything still unfilled then comes back to you the next time Bread is open and unlocked. Until then, that amount stays reserved for the order. **Auto accept** is the switch below **Cancel if not filled within**. With it on, Bread adds the tokens you get from the swap to your balance by itself. With it off, you accept them yourself in **Activity**. It's a different switch from **Auto-accept USDCX transfers**, which is for incoming USDCX.

You can follow the order in **Activity** and stop it there with **Cancel swap**.

**If something goes wrong**

If Bread says **Price unavailable. Try again shortly.**, wait a moment and get a new quote. If it says **No swap tokens are configured for this network yet.**, Swap isn't available on the network you're using. Don't change network settings to get around it. If the problem continues, contact [support](/feedback).

If a swap is interrupted, let the wallet sync, then check **Activity** and both token balances before you try again. See [*How do I prepare for Mainnet and check my network?*](#setup-and-basic-use/how-do-i-prepare-for-mainnet-and-check-my-network)
