# Traveler

여행 일정을 넣으면 두 사람 캐릭터가 지도 위 동선을 따라 움직이고, 장소마다 할 것·현지어 표현·가는 법·결제 팁이 뜨는 여행 웹앱.

- 같은 **여행 코드**를 쓰는 사람끼리 일정·경비·사진 기록·체크리스트를 함께 보고 고쳐요.
- 환율은 [Frankfurter](https://frankfurter.dev) (ECB 기준환율)에서 자동으로 불러와요.
- 장소 검색은 OpenStreetMap Nominatim, 실제 지도 타일은 © OpenStreetMap 기여자.
- 데이터는 Supabase(`travel_` 테이블·함수)에 저장돼요. 테이블은 직접 열리지 않고, 여행 코드를 받는 함수로만 읽고 써요.

## 파일
- `index.html` — 화면과 스타일
- `app.js` — 앱 로직
- `manifest.webmanifest`, `icon*.png`, `icon.svg` — 홈 화면 추가용
