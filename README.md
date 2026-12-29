# Kone Plus 🔑

A powerful and lightweight userscript designed for **[kone.gg](https://kone.gg/)** and supported file hosting platforms. It automatically decodes Base64-encoded links in posts and comments, provides interactive link health status cards, and automates password entry across various file sharing services.

Version **3.3.1** checks link status without opening destination tabs. Most hosts use direct passive HTTP GET, while MEGA and TeraBox use their public share-status endpoints because their pages are JavaScript-only shells. When a host only returns an app shell or bot challenge, the card reports `확인 불가` instead of guessing that the link is alive. LinkEnc / PTEO encrypted links are detected and decrypted client-side with the saved channel password.

---

## ✨ Features

- **⚡ Automatic Base64 Decoding**
  - Detects single or recursively encoded Base64 strings within posts and comments.
  - Seamlessly transforms decoded text into rich, interactive link cards without breaking layout formatting.

- **🔗 Passive Link Status (Direct Web Scraping / Non-API)**
  - **No Automatic Tabs**: Decoding and checking never open destination tabs or browser windows. Only manually clicking a link opens it.
  - **Direct URL Inspection (Non-API)**: Performs lightweight, direct background HTTP GET requests to the link's own URL rather than third-party backend API endpoints.
  - **MEGA / TeraBox status**: MEGA files/folders are checked through MEGA's public read-only status endpoint (`g.api.mega.co.nz`), and TeraBox-family shares through `api/shorturlinfo`, so dead links are detected instead of showing the JS shell. Bot-verification or unknown responses stay `확인 불가`.
  - Parses response status codes and text/DOM patterns across all major file hosts (Gofile, KIO, UploadNow, Transfer.it, Workupload, Google Docs/Drive, MEGA, PikPak).
  - Identifies expired files (`링크 만료`), live shares (`링크 정상`), password requirements (`정상 (비번 필요)`), and permission barriers when the server response contains enough information. JavaScript-only pages and bot challenges are shown as `확인 불가` rather than a false green badge.
  - Color-coded status badges:
    - 🟢 Green: Active / Alive
    - 🔴 Red: Expired / Dead
    - ⚪ Default: Checking, access required, or file status not established
  - Recognized results are cached for 60 seconds within the current page.
  - Includes a one-click clipboard copy button for rapid URL sharing.

- **🔐 Smart Password Autofill & Manager**
  - **Header Quick Access**: Seamlessly integrates a key icon button into the kone.gg navigation bar.
  - **Global & Per-Channel Passwords**: Configure universal passwords or assign unique passcodes per channel (`# channel_name`).
  - **Mobile-Optimized UX**: Responsive modal window with horizontally scrollable pills navigation, full-width touch inputs, and no unwanted virtual keyboard popups on mobile browsers.
  - **Host Unlocking**: Detects supported password prompts and submits saved passwords. Gofile and generic adapters advance only after a new, explicit password error; a slow response is not treated as a wrong password.
  - **Web Link Encryption (LinkEnc / PTEO)**: Recognizes `linkenc.net` encrypted links, keeps their channel association across the redirect to `pteo.paranoiaworks.mobi`, and tries saved passwords to decrypt them client-side. Decrypted destinations are shown by the page and never opened automatically.
  - UploadNow short links and redirected share URLs retain the same channel password association.
  - Download buttons are never clicked automatically. After unlocking, choose downloads manually.

---

## 🌐 Supported File Hosts

| Platform | Domain | Supported Features |
| :--- | :--- | :--- |
| **KIO** | `kio.ac`, `kiosk.ac` | Direct collection status check, automated password attempt |
| **Gofile** | `gofile.io` | Direct response check (JS-only shell shows `확인 불가`), automated folder unlock |
| **Mega** | `mega.nz` | Public API status check (`링크 정상` / `링크 만료` / password-protected), decryption password auto-entry |
| **TeraBox** | `terabox.com`, `1024tera.com`, `4funbox.com`, `terabox.app` | Public API status check, expired/404 detection, password auto-entry |
| **PikPak** | `mypikpak.com` | Direct share code status check, password auto-entry |
| **Workupload** | `workupload.com` | Direct file status check (bot challenges show `확인 불가`), automated password form submission |
| **Transfer.it** | `transfer.it` | Direct response check (JS-only shell shows `확인 불가`), dialog password auto-entry |
| **Link Lock** | `jstrieb.github.io` | Encrypted-link status badge, client-side password decrypt retry |
| **LinkEnc (PTEO)** | `linkenc.net`, `pteo.paranoiaworks.mobi` | Encrypted-link status badge, client-side password decrypt auto-entry |
| **UploadNow** | `uploadnow.io` | Direct folder/expired check, password autofill |
| **Google Docs / Drive** | `docs.google.com`, `drive.google.com` | Direct missing-file & permission detection |

---

## 🚀 Installation

1. Install a userscript manager extension in your browser:
   - [Violentmonkey](https://violentmonkey.github.io/) (Recommended)
   - [Tampermonkey](https://www.tampermonkey.net/)
2. Open the userscript installation URL:
   - Click to install [`Kone_Plus.user.js`](https://raw.githubusercontent.com/ProofPage/Kone-Plus/main/Kone_Plus.user.js).
3. Confirm the installation prompt in your userscript manager.
4. Navigate to **kone.gg** and click the **Key (🔑)** button in the top navigation bar to configure your default passwords.

## Validation

Run the dependency-free checks with Node.js:

```sh
node --check Kone_Plus.user.js
node tests/direct-status.cjs
node tests/link-parsing.cjs
node tests/link-status.cjs
node tests/channel-isolation.cjs
node tests/linkenc-retry.cjs
node tests/password-attempts.cjs
node tests/linklock-retry.cjs
node tests/manual-download.cjs
```

---

## 📱 Mobile Browser Compatibility

Specifically optimized for mobile environments (e.g., Samsung Internet, Kiwi Browser, Firefox Mobile):
- Touch-friendly tap targets and controls.
- Virtual keyboard does not automatically pop up upon opening the password manager modal.
- Adaptive width layouts prevent button clipping on narrow viewports.

---

## 📄 License

Distributed under the [MIT License](LICENSE).
