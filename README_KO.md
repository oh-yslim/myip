# Site Status v1.1.2

[English](README.md) · [기본 사이트 목록](site-list.tsv)

현재 브라우저에서 관측한 공인 IP와 여러 서비스의 국가 판정을 비교하고, 지정한 사이트의 HTTPS 응답을 확인합니다. GitHub Pages에서 정적 파일만으로 실행됩니다. 별도 서버나 API 키가 필요 없습니다.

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
3. **Settings → Pages → Visit site**에서 열고 강력 새로고침한 후 상단 버전과 **View deployed TSV**의 목록을 확인합니다.
4. 파일이 최신인데 목록이 다르면 **Personal list** 표시를 확인합니다. 개인 목록을 유지하려면 새 항목을 직접 추가하세요. 저장소 목록으로 전환하려면 필요한 항목을 복사해 둔 뒤 **Restore repository list**를 누릅니다.

기존 저장소의 `site-list.tsv`를 직접 수정했다면 업데이트할 때 파일을 보존하세요. 압축을 푼 파일이 하위 폴더에 들어가지 않도록 확인하세요.

## 2. 사용 방법

- Check all: GeoIP와 저장된 사이트를 동시에 검사합니다. 처음에는 명시적으로 버튼을 눌러야 외부 서비스에 IP가 전달됩니다.
- Refresh GeoIP: 활성화된 직접 조회 Provider 및 IPv4/IPv6 관측용 ipify를 새로 검사합니다. 최대 동시 요청은 각 검사 그룹당 3개, 요청당 제한 시간은 MyIP.com 15초, 나머지 8초입니다. ifconfig.co는 요청 후 같은 탭에서 60초 동안 재호출하지 않고 남은 시간을 표시합니다. 새로고침해도 저장소를 사용할 수 있으면 이 제한이 유지됩니다. 제공자 이름을 클릭하면 새 탭에서 API 응답을 직접 확인할 수 있습니다. 수동 접속도 제공자 한도에 포함될 수 있습니다. IPv6 전용 조회가 실패해도 IPv4 연결이나 전체 인터넷 장애로 판단하지 않습니다.
- GeoIP provider settings: Provider 활성화/비활성화, Default Provider, 다음 방문부터 자동 검사 설정을 브라우저에 저장합니다. 최초 Default는 기존 Portal과 동일한 ipwho.is입니다. 실패 시 Unknown이며 다른 Provider의 국가로 대체하지 않습니다. 활성화한 Provider의 무료 API 정책 및 CORS 지원 여부는 달라질 수 있습니다.
- 국가 비교: 동일한 정규화 IP에서 얻은 국가만 묶어서 집계합니다. Default Provider와 같은 IP에서 다른 국가를 반환한 행을 강조합니다. IPv4와 IPv6 또는 서로 다른 출구 IP를 혼합하여 다수결하지 않습니다. 현재 주소는 관측 결과이며 모든 연결이 해당 IP를 쓴다는 보장은 없습니다.
- IP database lookups: 두 개 이상의 직접 GeoIP Provider가 동일한 IPv4를 보고하고 다른 IPv4가 없을 때만 수동으로 조회합니다. 2분 이내 결과를 사용하며 FreeIPAPI와 IPLocation.net에 해당 IPv4를 전달합니다. 응답 IP가 다르면 Reference mismatch입니다. ABEMA는 별도 수동 검사이며 국가 집계에서 제외합니다.
- Check sites: 저장된 최대 20개 공개 HTTPS 도메인을 일괄 검사합니다. 쿠키를 보내지 않고 리다이렉트를 따라가지 않습니다. 응답 시간은 브라우저가 관측한 요청 처리 시간으로, ICMP ping이나 완전한 페이지 로딩 시간이 아닙니다.
- Check a public domain: 한 도메인을 검사합니다. `https://`, 포트, 경로, IP 리터럴 없이 도메인만 입력합니다. 사이트 링크를 누르면 별도 탭에서 직접 열 수 있습니다.
- Saved site list: 탭으로 구분한 목록을 편집하고 Save list를 누릅니다. Restore repository list로 초기화할 수 있습니다.
- VPN 또는 네트워크를 변경한 뒤에는 Check all을 다시 누르십시오. 결과는 현재 페이지 메모리에만 존재하며 새로고침 시 지워집니다. 자동 검사 옵션을 켜면 이후 방문 때 새로 검사합니다. 주기적 폴링 및 자동 재시도는 없습니다. GeoIP의 확인 가능한 429는 Retry-After 또는 기본 10분을 적용합니다. 브라우저 저장소 삭제 시 설정과 cooldown이 초기화됩니다.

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

- **Repository list**를 사용하면 페이지를 열 때와 **Check sites**, **Check all**을 누를 때 배포된 TSV를 다시 읽습니다. 대기 중에는 자동으로 갱신하지 않습니다. 파일을 불러오거나 검증하지 못하면 오류를 표시하고 해당 사이트 일괄 검사를 중단합니다.
- **Personal list**는 **Save list**를 누른 브라우저에 저장한 개인 목록입니다. 저장소 변경과 무관하게 이 목록이 우선합니다.
- **Restore repository list**는 최신 배포 파일을 다시 받아 검증합니다. 성공하면 개인 목록과 편집 중인 내용을 교체하고 실패하면 둘 다 유지합니다.

## 4. GitHub Pages의 기술적 제한

GitHub Pages는 정적 호스팅입니다. 대상 사이트가 CORS 응답 헤더를 허용할 때만 브라우저 JavaScript가 실제 HTTP 상태를 읽을 수 있습니다. Google, YouTube 등 일반 웹사이트가 HTTP 상태를 공개한다는 보장은 없습니다. Unreadable · CORS or network는 CORS, DNS, TLS, 브라우저 확장, 네트워크 차단 등 여러 원인이 가능하므로 HTTP 403이나 서버 장애를 뜻하지 않습니다. 브라우저의 manual redirect 응답은 코드가 숨겨질 수 있습니다. 이 앱은 숨겨진 상태를 추정하지 않으며 no-cors를 정상 응답 판정에 사용하지 않습니다.

브라우저의 일반 방문과 자동 검사 결과는 쿠키, 인증, 요청 헤더에 따라 달라질 수 있습니다.

### 결과 확인

- **HTTP codes available 0/7**은 7건 모두 HTTP 코드를 읽지 못했다는 의미입니다. 웹 페이지에서 F12 → Console을 열고 Check sites를 다시 실행합니다. `blocked by CORS policy`가 표시되면 응답 공유 정책을 확인합니다. `ERR_NAME_NOT_RESOLVED`, `ERR_CERT_...`, `ERR_BLOCKED_BY_CLIENT` 등은 각각 이름 해석, 인증서, 클라이언트 차단 여부를 점검합니다.
- **Timeout · 15 s**는 MyIP.com의 요청 또는 본문 읽기가 제한 시간을 넘겼다는 뜻입니다. 지연 원인을 확정할 수 없습니다.
- **Redirect · code hidden**은 리다이렉트가 감지되었으나 세부 코드가 가려진 경우입니다. 검사 중 리다이렉트를 따라가지 않습니다.
- 실제로 읽은 HTTP 오류 코드는 403, 429 등 숫자 그대로 표시합니다.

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

## 참고 자료

- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors
- https://ifconfig.co/
- https://www.myip.com/api-docs/
