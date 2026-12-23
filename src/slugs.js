// 물건마다 여는 주소. https://japcholab.github.io/ask-first/stroller/ 처럼 쓴다. 한 번 공개한 주소는 바꾸지 않는다.
export const SLUGS = {
  유모차: 'stroller', 카시트: 'car-seat', 아기띠: 'baby-carrier', 기저귀: 'diaper', 물티슈: 'wet-wipes', 분유: 'formula',
  분유제조기: 'formula-maker', 젖병: 'baby-bottle', 유축기: 'breast-pump', 이유식: 'baby-food', '아기 침대': 'crib',
  '베이비 모니터': 'baby-monitor', '아기 안전용품': 'baby-safety', '아기 로션': 'baby-lotion', 아동복: 'kids-clothes', 장난감: 'toy',
  보드게임: 'board-game', 인형: 'doll',

  매트리스: 'mattress', 침대: 'bed', 소파: 'sofa', 의자: 'chair', 베개: 'pillow', 이불: 'duvet', 러그: 'rug', 커튼: 'curtain',
  조명: 'lamp', 수납용품: 'storage', 가구: 'furniture', 공구: 'tools', 냉장고: 'fridge', 김치냉장고: 'kimchi-fridge',
  식기세척기: 'dishwasher', 에어컨: 'aircon', 서큘레이터: 'circulator', 공기청정기: 'air-purifier', 정수기: 'water-purifier',
  비데: 'bidet', 샤워기: 'shower', 청소기: 'vacuum', 세제: 'detergent', 화장지: 'toilet-paper', 음식물처리기: 'food-waste',
  식물재배기: 'plant-grower', 원예용품: 'gardening',

  에어프라이어: 'air-fryer', 밥솥: 'rice-cooker', 커피머신: 'coffee-machine', 믹서기: 'blender', 전기레인지: 'cooktop',
  프라이팬: 'frying-pan', 냄비: 'pot', 주방칼: 'kitchen-knife', 그릇: 'dishes', 텀블러: 'tumbler', 와인잔: 'wine-glass',
  그릴: 'grill',

  선크림: 'sunscreen', 샴푸: 'shampoo', 향수: 'perfume', 바디워시: 'body-wash', 바디로션: 'body-lotion', 세럼: 'serum',
  수분크림: 'moisturizer', 토너: 'toner', 마스크팩: 'face-mask', 클렌징: 'cleanser', 쿠션: 'cushion-foundation',
  '립 제품': 'lip', 마스카라: 'mascara', 아이라이너: 'eyeliner', 아이크림: 'eye-cream', 핸드크림: 'hand-cream', 염색약: 'hair-dye',
  전기면도기: 'electric-shaver', 면도기: 'razor', 드라이기: 'hair-dryer', 고데기: 'hair-iron', 전동칫솔: 'electric-toothbrush',
  구강세정기: 'water-flosser', 치약: 'toothpaste', '뷰티 기기': 'beauty-device', '남성 화장품': 'mens-skincare',

  커피: 'coffee', 차: 'tea', 과자: 'snack', 초콜릿: 'chocolate', 탄산음료: 'soda', '에너지 음료': 'energy-drink', 맥주: 'beer',
  와인: 'wine', 위스키: 'whisky', 막걸리: 'makgeolli', 라면: 'ramen', 간편식: 'ready-meal', 시리얼: 'cereal',
  아이스크림: 'ice-cream', 생수: 'bottled-water', 김치: 'kimchi', '단백질 보충제': 'protein', 우유: 'milk',

  러닝화: 'running-shoes', 운동화: 'sneakers', 등산화: 'hiking-boots', 구두: 'dress-shoes', 가방: 'bag', 지갑: 'wallet',
  캐리어: 'suitcase', 주얼리: 'jewelry', 시계: 'watch', 운동복: 'sportswear', 패딩: 'padded-jacket', 코트: 'coat',
  재킷: 'jacket', 속옷: 'underwear', 브라: 'bra', 선글라스: 'sunglasses', 안경: 'glasses', 벨트: 'belt', 장갑: 'gloves',
  청바지: 'jeans', 티셔츠: 't-shirt', 골프웨어: 'golf-wear', 정장: 'suit', 수영복: 'swimsuit',

  스마트폰: 'smartphone', 태블릿: 'tablet', 노트북: 'laptop', '게이밍 PC': 'gaming-pc', 저장장치: 'storage-drive',
  이어폰: 'earphones', 헤드폰: 'headphones', 스피커: 'speaker', TV: 'tv', 모니터: 'monitor', 모니터암: 'monitor-arm',
  키보드: 'keyboard', 마우스: 'mouse', 스마트워치: 'smartwatch', 스마트밴드: 'smart-band', 프린터: 'printer', 보조배터리: 'power-bank',
  충전기: 'charger', '휴대폰 케이스': 'phone-case', 카메라: 'camera', 도어락: 'door-lock', 공유기: 'router',
  '전자책 리더기': 'ebook-reader', 프로젝터: 'projector', 드론: 'drone', 액션캠: 'action-cam', 턴테이블: 'turntable',
  '휴대폰 거치대': 'phone-holder',

  '강아지 사료': 'dog-food', '고양이 사료': 'cat-food', '반려동물 간식': 'pet-treats', '반려동물 장난감': 'pet-toy',
  '고양이 모래': 'cat-litter', '고양이 화장실': 'litter-box', 캣타워: 'cat-tower', 이동장: 'pet-carrier', 배변패드: 'pee-pad',
  '펫테크 기기': 'pet-tech', 하네스: 'harness', '반려동물 미용용품': 'pet-grooming', '반려동물 영양제': 'pet-supplement',
  '어항 용품': 'aquarium',

  텐트: 'tent', '캠핑 의자': 'camping-chair', 캠핑용품: 'camping-gear', 골프채: 'golf-club', '홈트 기구': 'home-gym',
  요가매트: 'yoga-mat', 러닝머신: 'treadmill', 자전거: 'bicycle', 전기자전거: 'e-bike', 전동킥보드: 'e-scooter',
  '낚시 장비': 'fishing-gear', 라켓: 'racket', 서핑보드: 'surfboard', '스키 장비': 'ski-gear', 헬멧: 'helmet',

  영양제: 'supplement', 유산균: 'probiotics', 안마의자: 'massage-chair', 마사지기: 'massager', 혈압계: 'blood-pressure-monitor',
  혈당측정기: 'glucose-meter', 체온계: 'thermometer', 체중계: 'scale', 콘택트렌즈: 'contact-lens', 보청기: 'hearing-aid',
  안대: 'eye-mask', 온수매트: 'heated-mat',

  세단: 'sedan', SUV: 'suv', 전기차: 'electric-car', 오토바이: 'motorcycle', 타이어: 'tire', 블랙박스: 'dashcam', 펜: 'pen',
  '노트와 다이어리': 'notebook', 미술용품: 'art-supplies', 피아노: 'piano', 기타: 'guitar', 독서대: 'book-stand',
};
export const slugOf = (name) => SLUGS[name] || null;
