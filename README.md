# Site Status

[한국어 설명서](README_KO.md) · [Default site list](site-list.tsv)

Check the public IP addresses observed by several GeoIP services, compare their country reports, and inspect HTTPS responses from your browser. Site Status runs on GitHub Pages without a backend, a build step, or an API key.

## Publish on GitHub Pages

1. Extract the ZIP and commit the files at the root of your repository on `main`. The web app uses `index.html`, `app.js`, `style.css`, `site-list.tsv`, and `.nojekyll`. Keep both README files at the root.
2. Open **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, **main**, and **/ (root)**. Click **Save**.
3. Open **Actions** and check the Pages run for your commit. After deployment, open **Settings → Pages → Visit site**. The header shows **v1.1.2**.

Use the published HTTPS URL. Opening the HTML file directly from disk can prevent the browser from reading the TSV file.

## Use the app

- **Check all** runs the GeoIP and site checks. The first visit makes no third-party checks until you choose one. Automatic checks on subsequent visits are optional.
- **Refresh GeoIP** compares country codes for the same IP. A different IPv4 or IPv6 address belongs to a separate group. Change your default provider in **GeoIP provider settings**. If it fails, the country is shown as unknown.
- **Look up agreed IPv4** sends a recent address to FreeIPAPI and IPLocation.net only on request, when at least two providers report it and no other IPv4 was observed. **Check ABEMA** runs separately.
- **Check sites** sends HTTPS GET requests in groups of up to three concurrent requests, without cookies or automatic redirects. Select a domain to open it manually. **Check a public domain** checks a single host without saving it.
- After changing your VPN or network, run **Check all** again. Each destination sees the IP used to reach it.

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
3. Hard-refresh the site and check the version. Click **View deployed TSV** to inspect the published data. If the TSV is current, check whether **Personal list** is active.
4. In repository mode, **Check sites** and **Check all** fetch the deployed TSV again. An idle tab does not poll. If the file is missing or invalid, the site check stops and displays an error.

## Reading results and privacy

A visible 403 means the server denied this request. **Unreadable · CORS or network** means the browser could not expose the response. See the developer console for details. A hidden redirect, a timeout, or an unreadable response cannot determine whether the site works in a normal tab. MyIP.com has a 15-second timeout, other checks use 8 seconds. The app waits at least 60 seconds between automatic requests to ifconfig.co in the same session.

Only check domains you trust. The host and third-party services can log requests. Keep credentials and private addresses out of the public repository. Browser storage holds settings, the personal list, and rate-limit timers. IP and country results stay in page memory.

## Development

Run `node tests/test_checks.cjs` with Node.js 20 or later for offline tests using simulated responses. The optional browser test in `tests/test_browser.py` requires Python, Playwright, and Chromium at `/usr/bin/chromium`.

[GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Publication timing](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) · [CORS errors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors)
