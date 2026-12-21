# Site Status v1.2.0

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
4. 아래의 터미널에 붙여넣고 Enter를 누릅니다. 검사 결과는 터미널에 표시되며 GitHub Pages로 전송되지 않습니다.

| 환경 | 실행 프로그램 | 준비 사항 |
| --- | --- | --- |
| Windows | Windows PowerShell 5.1 또는 PowerShell 7 | `curl.exe` |
| Linux | Bash | `curl` |
| Android | [Termux](https://termux.dev/)의 Bash | curl이 없다면 Termux에서 `pkg install curl` 실행 |

관리자 권한은 필요하지 않습니다. 스크립트는 브라우저에서 생성됩니다. 현재 적용된 목록의 검증된 도메인만 포함하며 표시명과 UA는 명령에 들어가지 않습니다. 목록을 변경하면 저장 후 새 스크립트를 다시 복사하세요. **Check a single domain → Use domain**으로 한 도메인만 임시로 검사할 수 있습니다. **Use full list**를 누르면 원래 목록으로 돌아갑니다.

### 터미널 출력 예시

```text
HTTP  Seconds   Curl  Domain
200   0.315000     0  ok.example.org
403   0.242000     0  denied.example.org
000   8.000000    28  slow.example.org
```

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

v1.2.0에서는 Linux의 로컬 HTTPS 서버와 Bash에서 Linux용 및 Termux용 코드의 200·302·403·429 응답과 8초 시간 초과를 확인했습니다. UA 추천, 복사와 수동 선택, 목록 처리는 모의 시험으로 검증했습니다. Windows PowerShell, Android 실기기와 실제 브라우저의 권한 동작은 별도 검증이 필요합니다.

## 참고 자료

- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors
- https://ifconfig.co/
- https://www.myip.com/api-docs/
- https://learn.microsoft.com/en-us/windows/curl/
- https://curl.se/docs/manpage.html
- https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
