# Site Status

[한국어 설명서](README_KO.md) · [Default site list](site-list.tsv)

Check the public IP addresses observed by several GeoIP services, compare their country reports, and check HTTPS responses from a terminal on your own device. Site Status runs on GitHub Pages without a backend, a build step, or an API key.

## Publish on GitHub Pages

1. Extract the ZIP and commit the files at the root of your repository on `main`. The web app uses `index.html`, `app.js`, `style.css`, `site-list.tsv`, and `.nojekyll`. Keep both README files at the root.
2. Open **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, **main**, and **/ (root)**. Click **Save**.
3. Open **Actions** and check the Pages run for your commit. After deployment, open **Settings → Pages → Visit site**. The header shows **v1.3.2**.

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
4. Paste the block into a terminal on the same device and press Enter. If curl is missing, Linux and Android show the proposed install command. Only type `y` if you want to install it.
5. When you see **Results copied**, select **Terminal results → Paste results**. If you see **Copy unavailable**, copy the marked report from the terminal first. If browser access is blocked, use Ctrl+V or long-press and paste in the field. The app reads the clipboard only when you request it.
6. The table displays HTTP and curl results, the terminal time, and the observed public IP and country. If the browser has completed a GeoIP check for the same IP family, the app compares addresses. **Clear** clears the table in this tab. Clipboard contents and system clipboard history are separate.

### Automatic copying

After the final site, the script tries to replace the clipboard with a single text report, including the public IP, domains, remote IPs and server labels. It prints results even without clipboard support. Reports are parsed locally, never executed, uploaded or saved in browser storage. Review system clipboard sync settings if the list is private.

| Platform | Terminal | Clipboard support |
| --- | --- | --- |
| Windows | Windows PowerShell 5.1 or PowerShell 7 with `curl.exe` | `Set-Clipboard` |
| Linux | POSIX shell or Bash | Wayland uses `wl-copy` from `wl-clipboard`. X11 uses `xclip` or `xsel`. WSL can use `clip.exe`. |
| Android | [Termux](https://termux.dev/) | `termux-clipboard-set` and `timeout`. For standard builds, install the compatible [Termux:API app](https://github.com/termux/termux-api) from the same source and run `pkg install termux-api`. |

The script does not install clipboard helpers. A headless or remote SSH session may have no access to the clipboard of the device running the browser.

### When the terminal cannot copy

If the clipboard tool is missing or returns an error, the script prints the same report again between `========== BEGIN REPORT ==========` and `========== END REPORT ==========`. It makes no additional requests. Copy any of these into **Terminal results**:

- Just the report, from `Site Status report v2` through the final domain row.
- The complete block including both markers.
- The terminal output containing that block, including curl errors outside it. Avoid copying unrelated secrets from your shell history.

Keep each marker on its own line. With multiple blocks, the page displays the last block and indicates how many it found. Incomplete markers or an invalid final report cause an error. Select one complete block and try again. The transcript limit is 262,144 characters and the report limit is 12,000. If your terminal inserts line breaks inside rows, copy again without hard wrapping. After updating the site, copy a fresh script to get the new fallback.

### Installing curl when missing

The Linux script checks available package managers on the device running the script. It uses the first available command in this order.

| Package manager | Proposed command |
| --- | --- |
| Alpine | `apk add curl` |
| openSUSE | `zypper install curl` |
| Debian, Ubuntu | `apt-get install curl` |
| Fedora, RHEL and related distributions | `dnf install curl`, `microdnf install curl` or `yum install curl` |
| Arch, Manjaro | `pacman -S --needed curl` |
| Void | `xbps-install curl` |
| APT fallback | `apt install curl` |

A non-root Linux user needs sudo or doas for the installation only. In a regular Termux session the script uses `apt install curl` or falls back to `pkg install curl`. It does not change repository sources, refresh all package indexes, or run a system upgrade. A package manager may prompt again. If installation fails, check the configured repositories and package indexes before trying again. Declining or running without an interactive terminal when curl is missing skips installation and stops the check.

The checks themselves need no elevated privileges. To check a single host, open **Check a single domain**, enter a bare public domain, then select **Use domain**. **Use full list** returns to the saved list. Scripts contain a snapshot of the validated domains. After edits, save the list and copy the updated script again.

### Terminal output

The terminal first contacts Cloudflare Trace once (5-second limit). If unavailable, the report shows Unknown and the checks continue. This IP is specific to that connection. Other destinations may use a different route, proxy or address family.

One HTTPS GET per domain, in list order, with an eight-second limit per request. The script checks the root path, verifies TLS, discards the body and does not send browser cookies, follow redirects or retry. The elapsed time includes body transfer. One failed request does not stop the batch.

```text
Site Status report v2
Checked  2026-12-21 11:12:13 +0900
Public IP  192.0.2.9  |  Country  JP  |  Cloudflare Trace
HTTP  Seconds   Curl  Domain | Server | Remote IP | HTTP version | CF
200  0.315000  0  ok.example.org | nginx | 192.0.2.1 | 2 | -
403  0.242000  0  denied.example.org | AkamaiGHost | 192.0.2.2 | 1.1 | -
403  0.120000  0  verify.example.org | cloudflare | 2001:db8::1 | 2 | challenge
000  8.000000  28  slow.example.org | - | - | - | -
```

**Paste results** accepts both v2 and earlier v1.3.0 reports (`Site Status report v1`). Older reports have no server, remote IP, HTTP version or challenge flag. Copy a new script to collect those fields.

- **403 Forbidden** means this particular request was refused. Anti-bot protection is one possible reason. It does not prove an IP block. Open a domain you recognize in your browser to check manually. One notice appears below the table if any response is 403.
- **Server** shows the response's Server value, which may identify a proxy or CDN. It cannot establish the cause of a 403. Missing or unsupported values display as a dash. **Cloudflare Challenge** appears only when the response includes `cf-mitigated: challenge`.
- **Details** under a domain shows the connected peer IP (possibly a proxy) and HTTP version when known. This address is separate from your public IP at the top of the report.
- The terminal filters the same GET response in memory. Only the Server value (up to 128 printable ASCII characters excluding the report separator), connection metadata and challenge flag are added to each row. Raw headers, cookies and response bodies are excluded from the report and clipboard. The scripts work without curl 7.84's header formatting feature.
- The table uses green for 2xx, blue for 3xx, orange for 4xx and challenges, and red for server and transfer errors. The HTTP status and curl exit code are independent. HTTP 000 means no HTTP response code was obtained. Curl 0 means the transfer completed, even for HTTP errors. Other curl codes include 6 (DNS), 7 (connection), 28 (timeout) and 60 (certificate verification). A transfer can fail after receiving an HTTP status.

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

On Linux, `node tests/test_shell.cjs` uses temporary command substitutes and util-linux script to check package selection, consent, clipboard routing, and report parsing. It does not install software. Run `node tests/test_https.cjs` on Linux with curl, OpenSSL, Bash, Dash and timeout to exercise both shell scripts against an isolated local HTTPS fixture. Real desktop clipboards, PowerShell, physical Android devices and browser permission prompts remain unverified.

[GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Publication timing](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) · [CORS errors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors)


[Windows curl](https://learn.microsoft.com/en-us/windows/curl/) · [curl manual](https://curl.se/docs/manpage.html) · [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)

- https://www.cloudflare.com/cdn-cgi/trace
- https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/readText
- https://github.com/bugaevc/wl-clipboard
- https://github.com/termux/termux-api

[Cloudflare challenge response header](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response/)
