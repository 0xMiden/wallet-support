---
id: how-do-i-switch-to-post-quantum-signing
title: How do I switch to post-quantum signing?
mainCategory: guardian
subcategory: guardian-protection
platforms: [extension-desktop, mobile]
---

Post-quantum signing switches your everyday key and emergency key from ECDSA to Falcon, a signature scheme designed to resist attacks from quantum computers. Your address and funds stay the same.

**Which Guardians support it**

On Mainnet, only **LambdaClass** and **Para** support it right now. If your Guardian is **Koda** or **Gateway Operator**, switch Guardian first. See [*How do I switch Guardian operators?*](#guardian-protection/how-do-i-switch-guardian-operators)

**Before you start**

- Use Bread on only one device. If you've added others, remove them first. See [*How do I use my wallet on more than one device?*](#security-and-recovery/how-do-i-use-my-wallet-on-more-than-one-device)
- Keep some USDCX for the network fee.

**Steps**

1. Select **Profile** (the person icon), then select **Cryptography** under **Security**.
2. **Cryptography** shows the scheme your keys use now, **ECDSA** or **Falcon**. Select **Switch signature scheme**.

   ![Bread's Cryptography page, showing ECDSA under Signature scheme, with the Switch signature scheme button at the bottom](E83-pq-cryptography.png)

3. Choose **Falcon**, marked **Post-quantum signing**, then select **Review switch**.

   ![Bread's Signature scheme page, with Falcon selected, marked Post-quantum signing, and the Review switch button](E84-pq-choose-scheme.png)

4. On **Switch to Falcon**, check that **Everyday key** and **Recovery key** read **Falcon**, and that **Guardian acknowledgement** reads **ECDSA**. **Recovery key** is your emergency key. Check the **Maximum network fee**, then select **Confirm switch**.

   ![Bread's Switch to Falcon page, with both Wallet keys reading Falcon, Guardian acknowledgement reading ECDSA, the Maximum network fee and the Confirm switch button](E85-pq-review-switch.png)

5. Wait while Bread switches your keys. If you removed your recovery phrase from this device, Bread asks you to enter it.
6. When **Signature scheme switched** appears, select **Back to homepage**.

   ![Bread's Signature scheme switched screen, with the Back to homepage button](E86-pq-switched.png)

If you leave before the switch finishes, **Cryptography** shows **View switch progress** until it's done.

**Switch back to ECDSA**

Follow the same steps, and choose **ECDSA** in step 3. The review page then reads **Switch to ECDSA**.
