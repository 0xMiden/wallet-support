---
id: what-is-local-proving
title: What is local proving?
mainCategory: manage-wallet
subcategory: activity-and-transaction-status
platforms: [extension-desktop, mobile]
---

Local proving means Bread generates your transaction's proof on your own device instead of sending it to a remote service.

Bread uses delegated proof generation by default. To prove on your device instead, select **Profile** (the person icon), then **General**, and turn off **Delegate Proof Generation**. Bread then proves transactions on your device, except bridge withdrawals and Earn deposits, which still try the remote service.

Even with delegated proof generation on, Bread proves on your device when the remote service can't be reached. It shows **Proving service unavailable** and uses local proving until the service is back.

See [*What is delegated proof generation?*](#activity-and-transaction-status/what-is-delegate-proof-generation)
