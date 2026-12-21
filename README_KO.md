# Site Status v1.0.0

OCI-WG-Portal v3.9.14의 Site Status를 기반으로 만든 독립 정적 웹 앱입니다. HTML/CSS/JavaScript만 사용합니다. OCI, Docker, WireGuard 서버, 계정, API 키, 빌드 과정은 필요하지 않습니다.

## 1. GitHub Pages 배포

1. GitHub에서 `site-status`라는 새 공개 Repository를 생성합니다. 공개 저장소의 파일 및 Pages 사이트는 누구나 볼 수 있으므로 개인 도메인이나 토큰은 저장하지 마십시오.
2. ZIP을 풀고 `index.html`, `style.css`, `app.js`, `site-list.tsv`, `.nojekyll` 파일을 저장소 루트에 업로드하여 `main` 브랜치에 Commit합니다. 숨김 파일 `.nojekyll`도 포함하는 것을 권장합니다. README 및 tests는 선택 사항입니다.
3. Repository의 Settings → Pages → Build and deployment → Source에서 Deploy from a branch를 선택합니다.
4. Branch: `main`, Folder: `/ (root)`를 선택하고 Save합니다.
5. 배포가 완료되면 Pages 설정에 표시되는 주소로 접속합니다. 기본 주소 형식은 `https://<GitHub 사용자명>.github.io/site-status/`입니다.

별도 Actions workflow, npm, Python 런타임, Workers는 필요 없습니다. Pages 서비스 정책 및 사용량 제한은 GitHub 공식 문서를 확인하십시오.

## 2. 사용 방법

- Check all: GeoIP와 저장된 사이트를 동시에 검사합니다. 처음에는 명시적으로 버튼을 눌러야 외부 서비스에 IP가 전달됩니다.
- Refresh GeoIP: 활성화된 직접 조회 Provider 및 IPv4/IPv6 관측용 ipify를 새로 검사합니다. 최대 동시 요청은 각 검사 그룹당 3개, 요청당 제한 시간은 8초입니다. IPv6 전용 조회가 실패해도 IPv4 연결이나 전체 인터넷 장애로 판단하지 않습니다.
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
```

위 세 항목은 OCI-WG-Portal v3.9.14 배포 패키지의 기본 목록을 그대로 사용했습니다. 기존 운영 서버에서 별도로 편집한 목록은 포함되지 않습니다. 브라우저에서 저장한 목록은 저장소 기본값보다 우선하며 해당 브라우저에서 Restore repository list를 누르면 최신 배포 기본값을 사용합니다.

## 4. GitHub Pages의 기술적 제한

GitHub Pages는 정적 호스팅입니다. 대상 사이트가 CORS 응답 헤더를 허용할 때만 브라우저 JavaScript가 실제 HTTP 상태를 읽을 수 있습니다. Google, YouTube 등 일반 웹사이트가 HTTP 상태를 공개한다는 보장은 없습니다. CORS / network error는 CORS, DNS, TLS, 브라우저 확장, 네트워크 차단 등 여러 원인이 가능하므로 HTTP 403이나 서버 장애를 뜻하지 않습니다. 브라우저의 manual redirect 응답은 코드가 숨겨질 수 있습니다. 이 앱은 숨겨진 상태를 추정하지 않으며 no-cors를 정상 응답 판정에 사용하지 않습니다.

Workers나 Actions에서 검사하면 해당 서버의 출구 IP가 사용됩니다. 사용자 VPN 출구에서 모든 사이트의 상태를 확인해야 한다면 권한을 부여한 로컬 브라우저 확장 또는 로컬 CLI 같은 별도 검사 수단이 필요합니다. 브라우저 직접 접속과 GET 검사 결과는 인증, 쿠키, User-Agent, Origin 등에 따라 다를 수 있습니다.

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

검증: Node.js 문법 검사 및 Chromium에서 모의 응답을 주입한 UI 회귀 시험 통과. GeoIP 국가 불일치, IPv4/IPv6, 403/429, 네트워크 오류, 리다이렉트, 기본 Provider 실패, 목록 검증, 저장/복원, 자동 검사, 모바일 화면 폭을 확인했습니다. 테스트 환경의 외부/로컬 URL 탐색이 차단되어 실제 GitHub Pages 배포, 실제 CORS 헤더 및 API 가용성은 확인하지 못했습니다. 배포 후 실기기에서 검증해야 합니다.

참고: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

CORS: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors
