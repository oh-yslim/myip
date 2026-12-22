# Site Status v1.3.2

[English](README.md) · [기본 사이트 목록](site-list.tsv)

현재 브라우저에서 관측한 공인 IP와 여러 서비스의 국가 판정을 비교하고, 사용 중인 기기의 터미널에서 지정한 사이트의 HTTPS 응답을 확인합니다. GitHub Pages에서 정적 파일만으로 실행됩니다. 별도 서버나 API 키가 필요 없습니다.

## 1. GitHub Pages 배포

1. GitHub에서 `site-status`라는 새 공개 Repository를 생성합니다. 공개 저장소의 파일 및 Pages 사이트는 누구나 볼 수 있으므로 개인 도메인이나 토큰은 저장하지 마십시오.
2. ZIP을 풀고 `index.html`, `style.css`, `app.js`, `site-list.tsv`, `.nojekyll` 파일을 저장소 루트에 업로드하여 `main` 브랜치에 Commit합니다. 숨김 파일 `.nojekyll`도 포함하는 것을 권장합니다. 저장소 첫 화면에 소개가 표시되도록 영문 `README.md`와 한글 `README_KO.md`도 루트에 둡니다. 테스트 파일은 선택 사항입니다.
3. Repository의 Settings → Pages → Build and deployment → Source에서 Deploy from a branch를 선택합니다.
4. Branch: `main`, Folder: `/ (root)`를 선택하고 Save합니다.
5. 배포가 완료되면 Pages 설정에 표시되는 주소로 접속합니다. 기본 주소 형식은 `https://<GitHub 사용자명>.github.io/site-status/`입니다.

별도 Actions workflow, npm, Python 런타임, Workers는 필요 없습니다. Pages 서비스 정책 및 사용량 제한은 GitHub 공식 문서를 확인하십시오.

### Codespaces에서 푸시한 변경이 보이지 않을 때

1. Codespaces 터미널에서 `git status -sb`와 `git log -1 --oneline`을 실행합니다. GitHub 저장소에서 배포 브랜치와 커밋 번호를 비교합니다. 다른 브랜치에 푸시했다면 변경 사항을 배포 브랜치에 병합합니다.
2. **Actions**에서 해당 커밋의 Pages 배포가 성공했는지 확인합니다. 푸시 후 사이트에 반영되기까지 최대 10분 걸릴 수 있습니다.
3. **Settings → Pages → Visit site**에서 열고 강력 새로고침한 후 상단 버전과 **View TSV**의 목록을 확인합니다.
4. 파일이 최신인데 목록이 다르면 **Personal list** 표시를 확인합니다. 개인 목록을 유지하려면 새 항목을 직접 추가하세요. 저장소 목록으로 전환하려면 필요한 항목을 복사해 둔 뒤 **Restore repository list**를 누릅니다.

기존 저장소의 `site-list.tsv`를 직접 수정했다면 업데이트할 때 파일을 보존하세요. 압축을 푼 파일이 하위 폴더에 들어가지 않도록 확인하세요.

## 2. 사용 방법

- 상단의 **Site Checker**를 누르면 사이트 목록과 검사 스크립트로 이동합니다. 다음 방문 시 자동 검사 설정은 GeoIP에만 적용됩니다.
- Refresh GeoIP: 활성화된 직접 조회 Provider 및 IPv4/IPv6 관측용 ipify를 새로 검사합니다. 최대 동시 요청은 각 검사 그룹당 3개, 요청당 제한 시간은 MyIP.com 15초, 나머지 8초입니다. ifconfig.co는 요청 후 같은 탭에서 60초 동안 재호출하지 않고 남은 시간을 표시합니다. 새로고침해도 저장소를 사용할 수 있으면 이 제한이 유지됩니다. 제공자 이름을 클릭하면 새 탭에서 API 응답을 직접 확인할 수 있습니다. 수동 접속도 제공자 한도에 포함될 수 있습니다. IPv6 전용 조회가 실패해도 IPv4 연결이나 전체 인터넷 장애로 판단하지 않습니다.
- GeoIP provider settings: Provider 활성화/비활성화, Default Provider, 다음 방문부터 자동 검사 설정을 브라우저에 저장합니다. 최초 Default는 기존 Portal과 동일한 ipwho.is입니다. 실패 시 Unknown이며 다른 Provider의 국가로 대체하지 않습니다. 활성화한 Provider의 무료 API 정책 및 CORS 지원 여부는 달라질 수 있습니다.
- 국가 비교: 동일한 정규화 IP에서 얻은 국가만 묶어서 집계합니다. Default Provider와 같은 IP에서 다른 국가를 반환한 행을 강조합니다. IPv4와 IPv6 또는 서로 다른 출구 IP를 혼합하여 다수결하지 않습니다. 현재 주소는 관측 결과이며 모든 연결이 해당 IP를 쓴다는 보장은 없습니다.
- IP database lookups: 두 개 이상의 직접 GeoIP Provider가 동일한 IPv4를 보고하고 다른 IPv4가 없을 때만 수동으로 조회합니다. 2분 이내 결과를 사용하며 FreeIPAPI와 IPLocation.net에 해당 IPv4를 전달합니다. 응답 IP가 다르면 Reference mismatch입니다. ABEMA는 별도 수동 검사이며 국가 집계에서 제외합니다.
- VPN 또는 네트워크를 변경한 뒤에는 **Refresh GeoIP**를 누르고 터미널에서 스크립트도 다시 실행하세요. GeoIP 결과는 페이지 메모리에만 남습니다. GeoIP의 HTTP 429 응답은 확인 가능한 Retry-After 또는 기본 10분을 적용합니다.

### Site Checker

1. 목록에서 도메인을 클릭하면 새 탭이 열립니다. 일괄 검사는 목록 옆의 스크립트를 이용합니다. 작은 화면에서는 목록 아래에 표시됩니다.
2. **Windows**, **Linux**, **Android** 중 실행할 환경을 선택합니다. 사용 중인 브라우저의 User-Agent(UA)를 표시하고 추천 환경에 **Recommended**를 붙입니다. 데스크톱 모드나 UA 축소로 판정이 틀릴 수 있어 세 가지 모두 선택 가능합니다.
3. 도메인과 코드를 확인한 뒤 **Copy script**를 누릅니다. HTTPS에서 클립보드 권한이 거부되면 선택된 텍스트를 수동으로 복사하세요.
4. 브라우저와 같은 기기의 터미널에 붙여넣고 Enter를 누릅니다. Linux와 Android에서 curl이 없으면 제안된 명령을 검토한 후 설치를 원할 때만 `y`를 입력하세요.
5. 마지막 사이트 검사 후 **Results copied**가 표시되면 페이지의 **Terminal results → Paste results**를 누릅니다. **Copy unavailable**이 나타나면 터미널 마지막에 표시된 보고서를 직접 복사한 뒤 같은 버튼을 누릅니다. 브라우저가 클립보드 읽기를 허용하지 않으면 그 아래 입력란에서 Ctrl+V 또는 길게 눌러 붙여넣기를 사용하세요.
6. 결과 표에 검사 일시와 시간대, IP, 국가, 도메인별 HTTP 응답, 전송 시간과 curl 종료 코드가 표시됩니다. 브라우저에서 같은 주소 체계(IPv4 또는 IPv6)의 GeoIP 조회를 완료했다면 IP 비교 결과도 표시됩니다. **Clear**로 표를 지울 수 있습니다.

### 결과 자동 복사

한 번의 검사가 끝나면 공인 IP, 도메인, 접속 상대 IP와 Server 값을 포함한 전체 결과를 클립보드에 한 번 복사합니다. 기존 클립보드 내용은 교체됩니다. 시스템 클립보드 기록과 기기 간 동기화 설정에 유의하세요. 가져온 내용은 현재 탭에서만 처리합니다. 서버로 전송하거나 코드로 실행하거나 브라우저 저장소에 남기지 않습니다. **Clear**는 시스템 클립보드에 영향을 주지 않습니다.

| 실행 환경 | 자동 복사에 필요한 도구 |
| --- | --- |
| Windows PowerShell 5.1 또는 PowerShell 7 | `curl.exe`와 `Set-Clipboard` |
| Linux Wayland | `wl-clipboard` 패키지의 `wl-copy` |
| Linux X11 | `xclip` 또는 `xsel` |
| WSL | Linux 데스크톱 도구가 없을 때 `clip.exe` 사용 가능 |
| Android Termux | `termux-clipboard-set`과 `timeout` |

일반 Termux 환경에서는 Termux와 동일한 배포처의 [Termux:API 앱](https://github.com/termux/termux-api)을 설치하고 Termux에서 `pkg install termux-api`를 실행하세요. 이미 `termux-clipboard-set`이 정상 작동하면 이 과정은 생략합니다.

클립보드 도구는 자동으로 설치하지 않습니다. GUI가 없는 서버 또는 SSH 세션에서는 브라우저가 실행 중인 기기의 클립보드를 사용할 수 없을 수 있습니다.

### 터미널에서 자동 복사가 실패할 때

복사 도구가 없거나 오류를 반환하면 스크립트가 복사하려던 보고서를 `========== BEGIN REPORT ==========`와 `========== END REPORT ==========` 사이에 다시 출력합니다. 사이트에 추가로 접속하지 않습니다. **Terminal results**에서 아래 세 가지 방식으로 가져올 수 있습니다.

- `Site Status report v2`부터 마지막 도메인 행까지 보고서 본문만 복사합니다.
- 시작과 끝 구분선을 모두 포함해서 복사합니다.
- 두 구분선이 있는 터미널 출력을 통째로 복사합니다. 구분선 바깥의 curl 오류 등은 무시합니다. 터미널 기록에 비밀번호나 토큰 등이 있다면 보고서만 복사하세요.

구분선은 각각 독립된 줄에 있어야 합니다. 여러 보고서가 있으면 맨 마지막 보고서를 표시하고 몇 건 중 마지막인지 알려 줍니다. 구분선이 짝을 이루지 않거나 마지막 보고서가 유효하지 않으면 오류가 표시됩니다. 이때는 완전한 보고서 한 건만 다시 복사하세요. 전체 입력은 262,144자, 보고서 본문은 12,000자까지 허용합니다. 터미널에서 긴 행을 여러 줄로 나누어 복사하면 인식하지 못할 수 있습니다. 배포 후에는 페이지에서 새 스크립트를 복사해 사용하세요.

### curl 설치 보조 기능

Linux의 POSIX 셸이나 Bash에서 실행할 수 있습니다. 실행 기기에서 다음 순서로 패키지 관리자를 확인하고 처음 발견한 도구를 사용합니다.

| 계열 | 제안하는 명령 |
| --- | --- |
| Alpine | `apk add curl` |
| openSUSE | `zypper install curl` |
| Debian, Ubuntu | `apt-get install curl` |
| Fedora, RHEL 등 | `dnf install curl`, `microdnf install curl`, `yum install curl` 순 |
| Arch, Manjaro | `pacman -S --needed curl` |
| Void | `xbps-install curl` |
| apt만 있는 환경 | `apt install curl` |

일반 Linux 계정에서는 설치 명령에만 `sudo` 또는 `doas`를 사용합니다. Termux에서는 일반 사용자로 `apt install curl`을 사용하고 apt가 없으면 `pkg install curl`을 제안합니다. 패키지 관리자가 추가 확인을 요구할 수 있습니다. 저장소 변경이나 전체 시스템 업그레이드는 수행하지 않습니다. 설치 거절 또는 비대화형 환경에서 curl이 없으면 검사 전에 종료합니다. 설치가 실패하면 저장소와 패키지 인덱스를 확인하세요.

검사 자체는 관리자 권한이 필요 없습니다. 스크립트는 브라우저에서 생성됩니다. 현재 적용된 목록의 검증된 도메인만 포함하며 표시명과 UA는 명령에 들어가지 않습니다. 목록을 변경하면 저장 후 새 스크립트를 다시 복사하세요. **Check a single domain → Use domain**으로 한 도메인만 임시로 검사할 수 있습니다. **Use full list**를 누르면 원래 목록으로 돌아갑니다.

### 터미널 출력 예시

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

이전 v1.3.0에서 복사한 `Site Status report v1`도 **Paste results**로 가져올 수 있습니다. 이전 결과에는 Server, 접속 상대 IP, HTTP 버전, Challenge 정보가 없으므로 새 정보를 보려면 스크립트를 다시 복사해 실행하세요.

- **Server**는 응답 헤더에 표시된 값을 보여 줍니다. CDN이나 프록시 정보가 표시될 수 있습니다. 누락된 값이나 지원하지 않는 형식은 `—`로 표시합니다. 이 값만으로 차단 사유를 확정할 수 없습니다.
- **Details**를 열면 연결 상대 IP와 HTTP 버전을 확인할 수 있습니다. 상대 IP는 프록시 주소일 수 있으며 상단의 공인 IP와 의미가 다릅니다. 두 값 모두 없으면 Details는 생략됩니다.
- **403 Forbidden**이 한 건이라도 있으면 표 아래에 안내문이 한 번 나타납니다. 봇 방어 정책으로 curl만 거부될 수 있으므로 IP 차단으로 단정하지 말고 알고 있는 도메인을 클릭해 브라우저에서 확인하세요.
- **Cloudflare Challenge**는 동일 응답에 `cf-mitigated: challenge`가 있을 때만 표시됩니다. HTTP 상태는 그대로 둡니다. 2xx는 녹색, 3xx는 파란색, 4xx와 Challenge는 주황색, 서버 및 전송 오류는 빨간색으로 표시합니다.
- 추가 요청 없이 기존 응답을 한 줄씩 처리합니다. 새로 기록하는 항목은 Server 값(구분자 | 를 제외한 출력 가능 ASCII 최대 128자), 연결 정보, Challenge 표시뿐입니다. 전체 헤더와 쿠키는 보고서나 클립보드에 넣지 않습니다. curl 7.84에서 추가된 헤더 출력 문법에 의존하지 않습니다.
- 첫 사이트를 검사하기 전에 Cloudflare Trace로 터미널의 공인 IP와 국가를 한 번 조회합니다. 제한 시간은 5초입니다. 조회 실패 시 Unknown을 표시하고 사이트 검사를 진행합니다. 목적지별 네트워크 경로나 IPv4·IPv6 사용 여부에 따라 IP가 다를 수 있습니다.
- HTTPS 루트 경로에 GET을 한 번씩 순서대로 요청합니다. 도메인당 최대 8초이며 자동 재시도와 리다이렉트 추적은 없습니다. 응답 본문은 저장하지 않습니다. Seconds는 전송에 걸린 전체 시간입니다.
- HTTP 403은 서버의 거부 응답입니다. 000은 HTTP 상태를 받지 못했다는 표기입니다. Curl 0은 전송이 완료되었다는 뜻이므로 HTTP 403과 함께 표시될 수 있습니다.
- curl 종료 코드 6은 DNS 오류, 7은 연결 실패, 28은 시간 초과, 60은 인증서 검증 실패를 의미합니다. HTTP 상태를 받은 뒤 전송이 실패할 수도 있습니다. 한 건이 실패해도 다음 사이트를 검사합니다.
- 앱별 VPN, 프록시, 로그인 쿠키, 요청 헤더에 따라 터미널과 브라우저의 결과가 다를 수 있습니다. 특히 Android에서는 Termux가 VPN 대상인지 확인하세요.

## 3. 기본 사이트 목록 수정

저장소의 `site-list.tsv`를 수정하여 Commit하면 배포 기본값을 바꿀 수 있습니다. 실제 탭 문자로 구분합니다.

```tsv
# Display name<TAB>Domain (HTTPS port 443 only)
Search	www.google.com
Video	www.youtube.com
Documentation	docs.oracle.com
Navitime	www.navitime.co.jp
NamuWiki	namu.wiki
JRE	www.jreast.co.jp
YahooJP	yahoo.co.jp
```

- **Repository list**를 사용하면 페이지를 열 때와 **Refresh list**를 누를 때 배포된 TSV를 다시 읽습니다. 대기 중에는 자동으로 갱신하지 않습니다. 파일을 불러오거나 검증하지 못하면 오류를 표시하고 현재 목록을 유지합니다.
- **Personal list**는 **Save list**를 누른 브라우저에 저장한 개인 목록입니다. 저장소 변경과 무관하게 이 목록이 우선합니다.
- **Restore repository list**는 최신 배포 파일을 다시 받아 검증합니다. 성공하면 개인 목록과 편집 중인 내용을 교체하고 실패하면 둘 다 유지합니다.

## 4. GeoIP 조회 오류

GeoIP 조회는 브라우저에서 실행하므로 제공자의 CORS 설정에 영향을 받습니다. **Unreadable · CORS or network**가 뜨면 F12 → Console에서 세부 오류를 확인하세요. **Timeout · 15 s**는 MyIP.com의 요청 또는 본문 읽기가 제한 시간을 넘겼다는 뜻입니다. 터미널의 사이트 검사에는 브라우저 CORS 정책이 적용되지 않습니다.

## 5. 보안 및 개인정보

- 앱 자체는 결과를 서버에 저장하지 않습니다. 선택한 GeoIP 서비스와 사이트는 요청의 IP를 볼 수 있고 자체 정책에 따라 로그를 저장할 수 있습니다. GitHub의 일반 접속 로그와는 별개입니다.
- 브라우저별 localStorage에 Provider 설정, 사이트 목록, 자동 검사 여부, GeoIP rate-limit 만료 시각만 저장합니다. 결과 IP 및 국가를 저장하지 않습니다.
- 공개 프록시, 외부 JS 라이브러리, 토큰, 로그인, OCI API, IP 변경 기능은 포함하지 않습니다.
- 사이트 입력은 공개 DNS 이름 형식만 허용하지만 브라우저에서 DNS 결과가 실제 공인 주소인지 검증할 수 없습니다. 신뢰할 수 있는 공개 도메인만 입력하십시오.
- 서비스별 무료 API 한도, CORS 정책 및 이용약관은 사용 전에 확인하십시오. Provider는 개별 비활성화할 수 있습니다.

## 6. 파일 및 검증

- `index.html` / `style.css` / `app.js`: UI 및 로직
- `site-list.tsv`: 배포 기본 목록
- `.nojekyll`: 정적 배포용
- `tests/test_browser.py`: 오프라인 Chromium 테스트 (개발 테스트에만 Python Playwright 필요)
- `tests/test_checks.cjs`는 Node.js 20 이상에서 `node tests/test_checks.cjs`로 실행합니다. 외부 네트워크 요청 없이 목록 갱신과 저장·복원, 응답 처리 등을 모의 시험합니다.

Linux에서 `node tests/test_shell.cjs`로 패키지 관리자 선택, 설치 동의와 거절, 복사 도구 선택, 결과 파싱을 모의 시험합니다. util-linux의 script 명령이 필요합니다. 이 테스트는 실제 패키지를 설치하지 않습니다. Linux에서 curl, OpenSSL, Bash, Dash, timeout을 준비한 뒤 `node tests/test_https.cjs`로 로컬 HTTPS 서버를 사용해 두 셸 스크립트를 검사할 수 있습니다. Windows PowerShell, Android 실기기, 실제 데스크톱 클립보드와 브라우저 권한 동작은 별도 확인이 필요합니다.

## 참고 자료

- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors
- https://ifconfig.co/
- https://www.myip.com/api-docs/
- https://learn.microsoft.com/en-us/windows/curl/
- https://curl.se/docs/manpage.html
- https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText

- https://www.cloudflare.com/cdn-cgi/trace
- https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/readText
- https://github.com/bugaevc/wl-clipboard
- https://github.com/termux/termux-api
- https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response/
