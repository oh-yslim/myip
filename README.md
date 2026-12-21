# Site Status

[한국어 설명서](README_KO.md) · [Default site list](site-list.tsv)

Check the public IP addresses observed by several GeoIP services, compare their country reports, and check HTTPS responses from a terminal on your own device. Site Status runs on GitHub Pages without a backend, a build step, or an API key.

## Publish on GitHub Pages

1. Extract the ZIP and commit the files at the root of your repository on `main`. The web app uses `index.html`, `app.js`, `style.css`, `site-list.tsv`, and `.nojekyll`. Keep both README files at the root.
2. Open **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, **main**, and **/ (root)**. Click **Save**.
3. Open **Actions** and check the Pages run for your commit. After deployment, open **Settings → Pages → Visit site**. The header shows **v1.2.0**.

Use the published HTTPS URL. Opening the HTML file directly from disk can prevent the browser from reading the TSV file.

## Use the app

- Select **Site Checker** to jump directly to the links and scripts. Automatic checks on future visits apply only to GeoIP.
- **Refresh GeoIP** compares country codes for the same IP. A different IPv4 or IPv6 address belongs to a separate group. Change your default provider in **GeoIP provider settings**. If it fails, the country is shown as unknown.
- **Look up agreed IPv4** sends a recent address to FreeIPAPI and IPLocation.net only on request, when at least two providers report it and no other IPv4 was observed. **Check ABEMA** runs separately.
- After changing your VPN, refresh GeoIP and run the local script again. Check that your terminal and browser use the intended VPN route, especially with per-app VPNs.

## Site Checker

1. Click a domain to open it in a new tab. For a batch check, use the script beside the list (below it on small screens).
2. Choose **Windows**, **Linux** or **Android**. The browser user agent (UA) is displayed locally and helps suggest a platform. Desktop mode and reduced UA strings can give the wrong hint. All three choices remain available. The UA string is never inserted into the script.
3. Review the displayed domains and script. Click **Copy script** over HTTPS. If the browser denies clipboard access, copy the selected text manually.
4. Paste the block into the appropriate terminal and press Enter. The terminal prints each result. No script execution or result upload takes place on GitHub Pages.

| Platform | Terminal | Requirements |
| --- | --- | --- |
| Windows | Windows PowerShell 5.1 or PowerShell 7 | `curl.exe` |
| Linux | Bash | `curl` |
| Android | [Termux](https://termux.dev/) with Bash | Run `pkg install curl` in Termux if needed |

No elevated privileges are required. To check a single host, open **Check a single domain**, enter a bare public domain, then select **Use domain**. **Use full list** returns to the saved list. Scripts contain a snapshot of the validated domains. After edits, save the list and copy the updated script again.

### Terminal output

One HTTPS GET per domain, in list order, with an eight-second limit per request. The script checks the root path, verifies TLS, discards the body and does not send browser cookies, follow redirects or retry. The elapsed time includes body transfer. One failed request does not stop the batch.

| HTTP | Seconds | Curl | Domain |
| --- | --- | --- | --- |
| 200 | 0.315 | 0 | ok.example.org |
| 403 | 0.242 | 0 | denied.example.org |
| 000 | 8.000 | 28 | slow.example.org |

These are examples. HTTP 403 is a response from the server. HTTP 000 means no HTTP status was received. Curl 0 indicates that the transfer completed, even for HTTP errors. Other curl codes include 6 (DNS), 7 (connection), 28 (timeout) and 60 (certificate verification). A transfer can fail after receiving an HTTP status. Compare with the domain link if the browser and terminal see different responses.

## Change the site list

**Repository list** uses [site-list.tsv](site-list.tsv). To change the shared defaults, edit the file on the publishing branch. Use one display name and a domain per line, separated by a literal tab. Up to 20 unique public HTTPS domains are allowed. Omit the scheme, path, port and IP literals. Empty lines and lines beginning with `#` are ignored.

```tsv
Navitime	www.navitime.co.jp
NamuWiki	namu.wiki
JRE	www.jreast.co.jp
YahooJP	yahoo.co.jp
```

**Personal list** takes priority in the browser where you clicked **Save list**. This saves a separate copy. To switch back, copy any entries you want to keep, then choose **Saved site list → Restore repository list**. A successful restore replaces your personal list and any unsaved edits. A failed restore keeps them.

### When a push does not appear

1. In Codespaces, run `git status -sb` and `git log -1 --oneline`. Compare the branch and commit with the repository on GitHub. Merge a feature branch into the publishing branch if necessary.
2. Check **Actions** for a successful Pages deployment of that commit. Allow up to ten minutes for publication.
3. Hard-refresh the site and check the version. Click **View TSV** to inspect the published data. If the TSV is current, check whether **Personal list** is active.
4. In repository mode, **Refresh list** fetches the deployed TSV again. An idle tab does not poll. If the file is missing or invalid, the active list is preserved and the page displays an error.

## Reading results and privacy

GeoIP providers are still queried by the browser. **Unreadable · CORS or network** means their response could not be read. See the browser console for details. MyIP.com has a 15-second timeout, other GeoIP checks use 8 seconds. The app waits at least 60 seconds between automatic requests to ifconfig.co in the same session.

Only check domains you trust. The host and third-party services can log requests. Keep credentials and private addresses out of the public repository. Browser storage holds settings, the personal list, and rate-limit timers. IP and country results stay in page memory.

## Development

Run `node tests/test_checks.cjs` with Node.js 20 or later for offline tests using simulated responses. The optional browser test in `tests/test_browser.py` requires Python, Playwright, and Chromium at `/usr/bin/chromium`.

For v1.2.0, both Bash variants were tested on Linux against local HTTPS responses (200, 302, 403, 429 and an 8-second timeout). UA selection, copying and list handling used simulated browser APIs. Windows PowerShell, physical Android devices and real browser prompts remain unverified.

[GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Publication timing](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) · [CORS errors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors)


[Windows curl](https://learn.microsoft.com/en-us/windows/curl/) · [curl manual](https://curl.se/docs/manpage.html) · [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)
