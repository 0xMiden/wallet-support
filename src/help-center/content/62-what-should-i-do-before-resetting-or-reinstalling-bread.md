---
id: what-should-i-do-before-resetting-or-reinstalling-bread
title: What should I do before resetting or reinstalling Bread?
mainCategory: manage-wallet
subcategory: security-and-recovery
platforms: [extension-desktop, mobile]
---

On the browser extension, if Bread shows **Browser storage is not responding**, your wallet data is not lost. Quit and reopen the browser completely to restore it. Don't reset Bread or reinstall the extension to fix it.

A reset can erase this installation's wallet keys, local history, contacts and settings. Resetting developer endpoints can also replace local wallet data. If you use **Forgot password?**, your current wallet stays on this device until you confirm **Replace your existing wallet?**. Choosing **Erase and restore wallet** then permanently erases it.

If your old device was lost or stolen, choose **Make this device the main one** when you recover, so that device can no longer sign for your account. When you recover with your recovery phrase on another device, Bread asks how this device should join your wallet. **Add this device** keeps your other devices working, so you can use the account on both. **Make this device the main one** removes every other device. Either way, this device gets its own everyday key, and a small network fee is paid from the account. A removed device shows **Another device holds this account**. If it still holds the recovery phrase, it can take the account back with **Make this device the main one**, which removes the other devices in turn.

Before you continue:

1. Confirm that you have the recovery phrase written correctly and stored offline. A passcode, password or biometric unlock alone cannot restore a wallet on a new installation.
2. Check which network and Guardian the account uses. Standard Guardian recovery needs your phrase and the Guardian operator that keeps your account state.
3. Check **Activity**, balances and any in-flight bridge or Earn transfers. If a swap is still open, select **Cancel swap** if Bread offers it, and don't reset until the funds are back in your balance. Record non-secret references you may need to follow up.
4. If Bread still works on one of your devices, don't remove it yet. First make sure you can get your wallet back another way, such as with your recovery phrase. Instructions for restoring from an encrypted wallet file might not match the version of Bread you have. That option may be missing from your version, or it may work differently. So don't count on the file alone to get your wallet back.

If you forgot the wallet password, use the wallet's recovery flow to reimport the account and choose new protection. Until you choose **Erase and restore wallet**, **Back to sign in** leaves your current wallet as it was. Support cannot reset your recovery phrase. If the phrase is missing, do not sign out or reset; contact [support](/feedback).

If your installed version offers **Profile** (the person icon) → **Security** → **Encrypted Wallet File**, treat that file as a sensitive backup. It is a snapshot, not a continuously updated copy; save a new snapshot after account changes. Keep it protected and never attach it to a support report. Availability depends on your wallet version and account type.

Restoring Guardian account state from a file does not by itself complete recovery. Replacing the everyday key can still need the Guardian operator; a compatible, previously saved everyday key pair can be another supported path in versions that offer it. Do not assume a file alone or an older snapshot guarantees recovery. If the operator is unavailable or you are unsure which backups you have, keep the working installation and contact [support](/feedback) before resetting.

Resetting does not cancel a transaction already submitted to a network. See [*How do I restore my wallet with a recovery phrase?*](#security-and-recovery/how-do-i-restore-my-wallet-with-a-recovery-phrase)
