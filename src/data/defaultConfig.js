/**
 * CRIP Smart Guide - Seed Configuration Data
 * Cảng Quốc tế Cam Ranh (Cam Ranh International Port)
 * 100% CMS-Driven data schema
 */

export const defaultConfig = {
  // 0. Admin Access Security (Salted SHA-256 hash — never stores plaintext PIN)
  adminAuth: {
    pinHash: "447950ae60c62c60e0139896d79d13768545c3013723e56cbbea9bab1b2bab94",
    pinLength: 6,
    updatedAt: null
  },

  // 0b. Duty Staff Accounts for /staff portal (6-digit per-account salted SHA-256 PINs)
  // Strictly scoped to claiming/replying SOS Live Chat & handling Safety Reports (NO website config access)
  staffAccounts: [
    {
      id: "staff-security",
      name: "An ninh Cảng",
      role: "An ninh & Trực ban Cổng Cảng 24/7",
      icon: "shield",
      pinHash: "356c9f64946fa2bd9d5758bee8b01d2ea9951e34ad3d036ae176c68018d6c29c",
      enabled: true,
      canHandleSafetyReports: true,
      updatedAt: null
    },
    {
      id: "staff-ops",
      name: "Trực điều hành",
      role: "Điều hành Khai thác & Phối hợp Chuyến tàu",
      icon: "radio",
      pinHash: "b0170e7d5e55391d6a668a478a8e6aae4ee4b5a0a613fa148f01f95335b3db1b",
      enabled: true,
      canHandleSafetyReports: true,
      updatedAt: null
    }
  ],

  // 1. Ship & Voyage Status (Primary ship kept synced with ships[0] for backward compatibility)
  ship: {
    id: "ship-1",
    name: "Spectrum of the Seas",
    berth: "Cầu Bến 01 - Cảng Quốc tế Cam Ranh",
    weather: {
      temp: "29°C",
      condition: {
        vi: "Trời trong, gió nhẹ, biển êm",
        en: "Clear sky, gentle breeze, calm sea",
        zh: "晴朗，微风，海面平稳",
        kr: "맑음, 산들바람, 파도 잔잔함"
      },
      icon: "Sun"
    },
    arrivalDate: "",
    arrivalTime: "07:00",
    allAboardDate: "",
    allAboardTime: "17:30", // All aboard cutoff time (HH:mm)
    departureDate: "",
    departureTime: "18:00",
    isOvernight: false,
    overnightNote: {
      vi: "Tàu cập cảng qua đêm — cầu thang lên xuống mở 24/24. Hành khách vui lòng mang theo thẻ tàu & hộ chiếu khi ra vào cảng.",
      en: "Overnight port stay — 24/7 gangway access is available. Please carry your cruise card & passport when going ashore.",
      zh: "游轮过夜停靠 — 舷梯24小时开放。上下岸请随身携带房卡与护照。",
      kr: "1박 이상 정박 — 승선 통로(갱웨이)가 24시간 개방됩니다. 외출 시 선박 카드와 여권을 꼭 지참해 주세요."
    }
  },

  // 1b. Active Ships List (Supports multiple cruise ships berthing simultaneously & overnight stays)
  ships: [
    {
      id: "ship-1",
      name: "Spectrum of the Seas",
      berth: "Cầu Bến 01 - Cảng Quốc tế Cam Ranh",
      arrivalDate: "",
      arrivalTime: "07:00",
      allAboardDate: "",
      allAboardTime: "17:30",
      departureDate: "",
      departureTime: "18:00",
      isOvernight: false,
      overnightNote: {
        vi: "Tàu cập cảng qua đêm — cầu thang lên xuống mở 24/24. Hành khách vui lòng mang theo thẻ tàu & hộ chiếu khi ra vào cảng.",
        en: "Overnight port stay — 24/7 gangway access is available. Please carry your cruise card & passport when going ashore.",
        zh: "游轮过夜停靠 — 舷梯24小时开放。上下岸请随身携带房卡与护照。",
        kr: "1박 이상 정박 — 승선 통로(갱웨이)가 24시간 개방됩니다. 외출 시 선박 카드와 여권을 꼭 지참해 주세요."
      }
    }
  ],

  // Emergency Broadcast Banner
  emergencyAlert: {
    enabled: false,
    message: {
      vi: "Tất cả hành khách lưu ý: Xe Shuttle chuyến cuối cùng về cảng lúc 16:30.",
      en: "Notice: The final shuttle bus back to the terminal departs at 16:30.",
      zh: "重要通知：返回码头航站楼的末班穿梭巴士将于 16:30 发车。",
      kr: "중요 안내: 터미널로 돌아가는 마지막 셔틀버스는 16:30에 출발합니다."
    }
  },

  // Terminal Wi-Fi
  wifi: {
    ssid: "CRIP_FREE_WIFI",
    password: "WelcomeToCamRanh"
  },

  // 2. Logistics & Transport
  logistics: {
    tourBusArea: {
      title: {
        vi: "Khu vực Xe Buýt Đoàn Du lịch (Ship Excursion)",
        en: "Ship Excursion Tour Bus Area",
        zh: "邮轮岸上游大巴集结区",
        kr: "기항지 관광 투어 버스 구역"
      },
      description: {
        vi: "Du khách đi tour của hãng tàu vui lòng di chuyển theo lối đi có mái che tới Bãi đỗ xe số 1 & 2. Tìm xe theo số hiệu ghi trên vé tour.",
        en: "Passengers on ship-organized tours should follow the covered walkway to Bus Parking Areas 1 & 2. Locate your bus by your tour group number.",
        zh: "请参加游轮岸上游的游客沿风雨连廊前往1号及2号大巴停车场。请根据游轮团票上的编号乘车。",
        kr: "선사 주최 단체 관광 승객은 지붕이 있는 보도를 따라 1, 2번 주차장으로 이동하여 티켓 번호의 버스에 탑승하세요."
      }
    },
    shuttleBus: {
      title: {
        vi: "Xe Trung chuyển Miễn phí ra Cổng (Free Shuttle)",
        en: "Free Shuttle Bus to Main Port Gate",
        zh: "免费港口穿梭巴士",
        kr: "항구 정문 무료 셔틀버스"
      },
      intervalMinutes: 15,
      operatingHours: "07:30 - 16:30",
      route: {
        vi: "Cầu tàu ➔ Nhà ga Cảng ➔ Cổng kiểm soát số 2 (Đón Taxi)",
        en: "Cruise Berth ➔ Passenger Terminal ➔ Security Gate 2 (Taxi Stand)",
        zh: "码头泊位 ➔ 旅客航站楼 ➔ 2号安检门（出租车接驳点）",
        kr: "선석 ➔ 여객 터미널 ➔ 제2검문소 (택시 승차장)"
      }
    }
  },

  // Listed Taxi Fares
  taxiFares: [
    {
      id: "mai-linh",
      company: "Taxi Mai Linh (Màu Xanh Lá)",
      hotline: "1055",
      openPrice: "11,000 VND",
      pricePerKm: "15,000 VND/km",
      fixedNhaTrang: "450,000 VND / chuyến (~45km)",
      fixedCamRanhCity: "250,000 VND / chuyến (~20km)",
      note: {
        vi: "Đã bao gồm phí qua cổng cảng. Yêu cầu bật đồng hồ tính cước.",
        en: "Port entry fee included. Please ensure meter is running.",
        zh: "包含港口通行费。请务必提醒司机打表计费。",
        kr: "항만 통행료 포함. 미터기 작동을 확인하세요."
      }
    },
    {
      id: "quoc-te",
      company: "Taxi Quốc Tế Cam Ranh",
      hotline: "0258 3 52 52 52",
      openPrice: "10,000 VND",
      pricePerKm: "14,500 VND/km",
      fixedNhaTrang: "420,000 VND / chuyến (~45km)",
      fixedCamRanhCity: "230,000 VND / chuyến (~20km)",
      note: {
        vi: "Tài xế có thể giao tiếp tiếng Anh cơ bản.",
        en: "Drivers have basic English communication skills.",
        zh: "司机具备基础英语交流能力。",
        kr: "기사가 기본적인 영어 소통이 가능합니다."
      }
    }
  ],

  // 3. Interactive Terminal POIs (Relative % coordinates + customizable icon & real photo)
  mapPois: [
    {
      id: "poi-1",
      category: "currency",
      icon: "BadgeDollarSign",
      iconImageUrl: "",
      photoUrl: "/images/places/poi-currency.jpg",
      x: 43,
      y: 38,
      name: {
        vi: "Quầy Đổi Ngoại Tệ & ATM",
        en: "Currency Exchange & ATM",
        zh: "货币兑换与自动取款机",
        kr: "환전소 및 ATM"
      },
      description: {
        vi: "Nhận đổi USD, EUR, CNY, KRW sang VND. Rút tiền mặt thẻ Visa/Mastercard.",
        en: "Exchange USD, EUR, CNY, KRW to VND. Cash withdrawal for Visa/Mastercard.",
        zh: "支持美元、欧元、人民币、韩元兑换越南盾，支持国际信用卡取现。",
        kr: "USD, EUR, CNY, KRW 환전. 비자/마스터카드 현금 인출."
      }
    },
    {
      id: "poi-2",
      category: "sim",
      icon: "Smartphone",
      iconImageUrl: "",
      photoUrl: "/images/places/poi-sim.jpg",
      x: 52,
      y: 38,
      name: {
        vi: "Quầy SIM 4G & Viễn Thông",
        en: "4G Tourist SIM & Telecom",
        zh: "4G旅游流量卡专柜",
        kr: "4G 관광용 SIM 카드 카운터"
      },
      description: {
        vi: "Gói cước du lịch Viettel / Vinaphone tốc độ cao trong ngày, kích hoạt ngay lập tức.",
        en: "High-speed Viettel / Vinaphone tourist data SIM, instantly activated.",
        zh: "越南Viettel/Vinaphone高速流量卡，即买即通，畅游无阻。",
        kr: "즉시 개통되는 비엣텔/비나폰 고속 관광용 유심 패키지."
      }
    },
    {
      id: "poi-3",
      category: "medical",
      icon: "HeartPulse",
      iconImageUrl: "",
      photoUrl: "/images/places/poi-medical.jpg",
      x: 72,
      y: 38,
      name: {
        vi: "Phòng Y Tế & Sơ Cấp Cứu Cảng",
        en: "Port Medical & First Aid",
        zh: "港口急救医疗站",
        kr: "항구 응급 의료소"
      },
      description: {
        vi: "Bác sĩ trực 24/7, thuốc chống say sóng, băng bó vết thương miễn phí.",
        en: "24/7 medical staff, seasickness tablets, complimentary first-aid care.",
        zh: "24小时值班医护，常备防晕船药及免费包扎应急处理。",
        kr: "24시간 의료진 상주, 멀미약 구비 및 무료 응급 처치."
      }
    },
    {
      id: "poi-4",
      category: "dutyfree",
      icon: "ShoppingBag",
      iconImageUrl: "",
      photoUrl: "/images/places/poi-dutyfree.jpg",
      x: 51,
      y: 60,
      name: {
        vi: "Cửa Hàng Miễn Thuế & Đặc Sản",
        en: "Duty Free & Local Souvenirs",
        zh: "免税店与当地特产",
        kr: "면세점 및 지역 특산품"
      },
      description: {
        vi: "Trầm hương Khánh Hòa, Yến sào Cam Ranh, Cà phê Robusta cao cấp.",
        en: "Agarwood incense, Cam Ranh bird's nest, premium Vietnamese coffee.",
        zh: "庆和省天然沉香、金兰燕窝、精品越南罗布斯塔咖啡。",
        kr: "카인호아 침향, 깜라인 제비집, 프리미엄 베트남 커피."
      }
    },
    {
      id: "poi-5",
      category: "wc",
      icon: "Sparkles",
      iconImageUrl: "",
      photoUrl: "/images/places/poi-wc.jpg",
      x: 73,
      y: 60,
      name: {
        vi: "Khu Vệ Sinh Trung Tâm (WC)",
        en: "Restrooms (WC)",
        zh: "中央卫生间 (WC)",
        kr: "중앙 화장실 (WC)"
      },
      description: {
        vi: "WC Nam / Nữ, phòng vệ sinh riêng cho người khuyết tật và phòng thay tã em bé.",
        en: "Men/Women restrooms, accessible cabin and baby-care room.",
        zh: "男/女洗手间，配备残障人士专用洗手间及母婴护理室。",
        kr: "남녀 화장실, 장애인 전용 칸 및 유아 휴게실 구비."
      }
    },
    {
      id: "poi-6",
      category: "shuttle",
      icon: "Bus",
      iconImageUrl: "",
      photoUrl: "/images/places/poi-shuttle.jpg",
      x: 48,
      y: 84,
      name: {
        vi: "Điểm Đón Xe Shuttle Bus Ra Cổng",
        en: "Shuttle Bus Pick-up Station",
        zh: "穿梭巴士乘车点",
        kr: "셔틀버스 승차장"
      },
      description: {
        vi: "Xe chạy liên tục mỗi 15 phút đưa khách ra Cổng kiểm soát số 2 để đón taxi.",
        en: "Departs every 15 mins to outer Security Gate 2 for taxi connection.",
        zh: "每15分钟循环发车，送旅客至2号门搭乘出租车。",
        kr: "15분 간격 운행, 택시 탑승이 가능한 외부 정문까지 이동."
      }
    }
  ],

  // 4. Discovery Itineraries (4h, 6h, 8h) with exact addresses, map coordinates, photo galleries & summaries
  itineraries: [
    {
      id: "itinerary-4h",
      duration: "4h",
      title: {
        vi: "4 Giờ: Thư Giãn Biển Bãi Dài & Chùa Từ Vân (Cam Ranh)",
        en: "4 Hours: Bai Dai Beach & Tu Van Seashell Pagoda (Cam Ranh)",
        zh: "4小时：白戴海滩漫步与慈云螺塔寺（金兰）",
        kr: "4시간: 바이 다이 비치 휴식 & 뜨반 사원 (깜라인)"
      },
      safeReturnNotice: {
        vi: "Nên bắt đầu quay lại cảng trước 15:30.",
        en: "Must start returning to the port before 15:30.",
        zh: "建议在 15:30 之前启程返回港口。",
        kr: "15:30 이전에는 항구로 복귀를 시작해야 합니다."
      },
      stops: [
        {
          id: "stop-bai-dai",
          name: {
            vi: "Bãi Dài Cam Ranh",
            en: "Bai Dai Beach Cam Ranh",
            zh: "金兰白戴海滩",
            kr: "깜라인 바이 다이 해변"
          },
          time: "1.5h",
          distanceFromPort: "~26 km",
          address: {
            vi: "Đại lộ Nguyễn Tất Thành, Bãi Dài, Xã Cam Hải Đông, Huyện Cam Lâm, Khánh Hòa",
            en: "Nguyen Tat Thanh Blvd, Bai Dai Beach, Cam Hai Dong, Cam Lam, Khanh Hoa",
            zh: "越南庆和省甘林县甘海东社白戴海滩阮必成大道",
            kr: "베트남 카인호아성 깜럼현 깜하이동 바이 다이 해변 응우옌떳타인 대로"
          },
          lat: 12.0628,
          lng: 109.1932,
          mapUrl: "",
          images: [
            "/images/places/bai-dai-beach.jpg",
            "/images/places/poi-shuttle.jpg"
          ],
          desc: {
            vi: "Bãi biển cát trắng hoang sơ, thưởng thức dừa xiêm tươi mát ngắm vịnh.",
            en: "Pristine white sandy coast, relax with fresh coconut water.",
            zh: "原生态的细腻白沙滩，品尝新鲜椰青，享受海湾美景。",
            kr: "깨끗한 백사장과 신선한 코코넛 워터로 즐기는 여유."
          },
          summary: {
            vi: "Bãi Dài là một trong những bãi biển đẹp và êm dịu nhất Khánh Hòa với bờ cát trắng mịn trải dài hơn 10km, làn nước xanh ngọc trong vắt và sóng nhẹ. Du khách có thể tắm biển, dạo bộ chụp ảnh, thưởng thức hải sản tươi sống và dừa xiêm tại các quán ven biển chỉ cách cảng khoảng 30–35 phút đi taxi.",
            en: "Bai Dai is one of Khanh Hoa's cleanest and calmest beaches, stretching over 10 km with powdery white sand and crystal-clear turquoise water. Just 30–35 minutes by taxi from the port, it is ideal for swimming, beachfront photos, fresh coconut water, and casual coastal seafood.",
            zh: "白戴海滩是庆和省最洁净平缓的海滩之一，绵延十余公里的细腻白沙配以清澈碧绿的海水。距港口车程约30–35分钟，非常适合戏水漫步、海边打卡、品尝新鲜椰青与当地海鲜。",
            kr: "바이 다이 해변은 10km 이상 펼쳐진 고운 백사장과 맑은 에메랄드빛 바다를 자랑하는 카인호아 대표 해변입니다. 항구에서 택시로 약 30~35분 거리에 있어 수영, 해변 산책, 신선한 코코넛 및 해산물을 여유롭게 즐기기에 좋습니다."
          }
        },
        {
          id: "stop-tu-van",
          name: {
            vi: "Chùa Từ Vân (Chùa Ốc)",
            en: "Tu Van Pagoda (Seashell Temple)",
            zh: "慈云寺（海螺与珊瑚塔）",
            kr: "뜨반 조개 사원"
          },
          time: "1.0h",
          distanceFromPort: "~16 km",
          address: {
            vi: "388 Đường 3 Tháng 4, Phường Cam Linh, TP. Cam Ranh, Khánh Hòa",
            en: "388 3 Thang 4 Street, Cam Linh Ward, Cam Ranh City, Khanh Hoa",
            zh: "越南庆和省金兰市甘灵坊4月3日路388号",
            kr: "베트남 카인호아성 깜라인시 깜린동 3월4일로 388번지"
          },
          lat: 11.9082,
          lng: 109.1462,
          mapUrl: "",
          images: [
            "/images/places/tu-van-pagoda.jpg",
            "/images/places/bai-dai-beach.jpg"
          ],
          desc: {
            vi: "Tháp Bảo Tích và đường hầm 18 tầng địa ngục dựng thủ công từ hàng triệu vỏ ốc, san hô.",
            en: "Tower built entirely of intricate seashells and coral reefs.",
            zh: "由数百万枚贝壳和天然珊瑚纯手工筑成的神奇宝积塔。",
            kr: "수백만 개의 조개껍질과 산호로만 손수 쌓아 올린 보적탑."
          },
          summary: {
            vi: "Xây dựng từ năm 1968 tại trung tâm TP. Cam Ranh, Chùa Từ Vân nổi tiếng độc nhất Việt Nam với Tháp Bảo Tích cao 39m kết ghép hoàn toàn bằng vỏ ốc, vỏ sò và đá san hô tự nhiên. Du khách nên mặc trang phục lịch sự khi vào khuôn viên chùa; thời gian di chuyển từ cảng khoảng 25 phút.",
            en: "Founded in 1968 in Cam Ranh City, Tu Van Pagoda is uniquely famed across Vietnam for its 39-meter Bao Tich Tower handcrafted entirely from natural seashells and coral stones, alongside a whimsical coral dragon tunnel. Modest attire is recommended; about 25 minutes from the port.",
            zh: "始建于1968年，位于金兰市中心，慈云寺以高39米、完全由天然海螺壳与珊瑚石手工拼砌而成的宝积塔闻名全越，院内还设有奇特的珊瑚龙隧道。入寺请着装得体，距港口约25分钟车程。",
            kr: "1968년 깜라인 시내에 세워진 뜨반 사원은 천연 조개껍질과 산호석으로만 정교하게 쌓아 올린 39m 높이의 보적탑으로 베트남 전역에 유명합니다. 사원 방문 시 단정한 복장을 권장하며 항구에서 약 25분 거리입니다."
          }
        }
      ]
    },
    {
      id: "itinerary-6h",
      duration: "6h",
      title: {
        vi: "6 Giờ: Di Sản Nha Trang (Tháp Bà Ponagar & Chợ Đầm)",
        en: "6 Hours: Nha Trang Heritage (Ponagar Cham Towers & Dam Market)",
        zh: "6小时：芽庄古韵风情（占婆塔与达姆市场）",
        kr: "6시간: 냐짱 문화 유적 (포나가르 참탑 & 담 재래시장)"
      },
      safeReturnNotice: {
        vi: "Nên xuất phát rời trung tâm Nha Trang về cảng trước 15:00.",
        en: "Depart downtown Nha Trang before 15:00 to avoid traffic.",
        zh: "请务必于 15:00 前离开芽庄市区返回港口。",
        kr: "교통 정체를 감안하여 15:00 이전에는 냐짱 시내를 출발하세요."
      },
      stops: [
        {
          id: "stop-ponagar",
          name: {
            vi: "Quần thể Tháp Bà Ponagar",
            en: "Ponagar Cham Towers",
            zh: "婆那加占婆塔",
            kr: "포나가르 참탑 사원"
          },
          time: "1.5h",
          distanceFromPort: "~48 km",
          address: {
            vi: "61 Đường Hai Tháng Tư, Phường Vĩnh Phước, TP. Nha Trang, Khánh Hòa",
            en: "61 Hai Thang Tu Street, Vinh Phuoc Ward, Nha Trang City, Khanh Hoa",
            zh: "越南庆和省芽庄市永福坊4月2日路61号",
            kr: "베트남 카인호아성 냐짱시 빈프억동 하이탕뜨로 61번지"
          },
          lat: 12.2654,
          lng: 109.1954,
          mapUrl: "",
          images: [
            "/images/places/ponagar-towers.jpg",
            "/images/places/long-son-buddha.jpg"
          ],
          desc: {
            vi: "Kiến trúc Vương quốc Champa cổ kính trên đồi Cù Lao nhìn ra dòng sông Cái.",
            en: "Ancient 8th-century Hindu Champa sanctuary on Cu Lao hill.",
            zh: "建于8世纪的古印度教占婆王国神庙，鸟瞰美丽丐河。",
            kr: "8세기 참파 왕국의 힌두교 유적지로 강 하구를 내려다보는 전망."
          },
          summary: {
            vi: "Quần thể đền tháp gạch nung Champa có niên đại từ thế kỷ VIII–XIII, tọa lạc trên đồi Cù Lao bên cửa sông Cái Nha Trang. Đây là biểu tượng văn hóa – kiến trúc cổ đặc sắc nhất vùng duyên hải Nam Trung Bộ, nơi du khách có thể chiêm ngưỡng nghệ thuật điêu khắc cổ và toàn cảnh bến thuyền sông Cái.",
            en: "Dating from the 8th to 13th centuries, this terracotta-brick Champa temple complex sits atop Cu Lao Hill overlooking the Cai River estuary. It is Nha Trang's most iconic heritage landmark, offering exquisite ancient stone carvings, traditional Cham dance performances, and sweeping harbor views.",
            zh: "建于公元8至13世纪的红砖占婆神庙建筑群，矗立在芽庄丐河入海口的古劳山丘上。这里是越南中南部最具代表性的历史古迹，可近距离欣赏古占婆雕刻艺术并俯瞰渔船点点的河湾全景。",
            kr: "8~13세기에 세워진 참파 왕국의 붉은 벽돌 사원 유적지로, 냐짱 까이강 하구가 내려다보이는 언덕 위에 자리하고 있습니다. 정교한 고대 석조 조각과 전통 무용 공연, 아름다운 강변 풍경을 함께 감상할 수 있습니다."
          }
        },
        {
          id: "stop-dam-market",
          name: {
            vi: "Chợ Đầm & Thưởng thức Nem nướng Ninh Hòa",
            en: "Dam Market & Ninh Hoa Grilled Pork Skewers",
            zh: "达姆圆形市场与宁和烤肉卷品尝",
            kr: "담 원형 시장 & 닌호아식 넴느엉 맛보기"
          },
          time: "1.5h",
          distanceFromPort: "~47 km",
          address: {
            vi: "Bến Chợ, Phường Vạn Thạnh, TP. Nha Trang, Khánh Hòa",
            en: "Ben Cho, Van Thanh Ward, Nha Trang City, Khanh Hoa",
            zh: "越南庆和省芽庄市万盛坊集市码头（达姆市场）",
            kr: "베트남 카인호아성 냐짱시 반타인동 벤쩌 (담 시장)"
          },
          lat: 12.2564,
          lng: 109.1924,
          mapUrl: "",
          images: [
            "/images/places/dam-market.jpg",
            "/images/places/poi-dutyfree.jpg"
          ],
          desc: {
            vi: "Khu chợ tròn biểu tượng của Nha Trang, mua quà lưu niệm và nếm nem nướng truyền thống.",
            en: "Iconic lotus-shaped market for souvenirs, crafts and street food.",
            zh: "芽庄标志性的圆形集市，选购手工艺品并品尝正宗越南小吃。",
            kr: "냐짱의 랜드마크 시장에서 기념품 쇼핑과 로컬 푸드 체험."
          },
          summary: {
            vi: "Chợ Đầm là khu chợ truyền thống lớn nhất trung tâm Nha Trang với kiến trúc hình hoa sen độc đáo. Nơi đây tập trung đầy đủ đặc sản Khánh Hòa (mực rim, yến sào, cà phê, hạt điều, đồ thủ công mỹ nghệ) cùng nhiều quán nem nướng Ninh Hòa và bún cá Nha Trang trứ danh. Nên chuẩn bị tiền mặt VND mệnh giá nhỏ.",
            en: "Dam Market is Nha Trang's largest traditional trading hub, renowned for its lotus-shaped architecture. Browse dried seafood, Vietnamese coffee, cashews, and handicrafts, and taste authentic Ninh Hoa grilled pork rolls nearby. Carrying small VND bills is recommended for smoother shopping.",
            zh: "达姆市场是芽庄市中心规模最大的传统集市，以莲花造型屋顶著称。这里汇聚了鱿鱼干、咖啡、腰果、沉香手工艺品等本地特产，周边还有正宗宁和烤肉卷与芽庄鱼粉。建议携带小面额越南盾现金。",
            kr: "담 시장은 연꽃 모양의 건축물로 유명한 냐짱 최대 재래시장입니다. 베트남 커피, 캐슈넛, 건어물, 수공예 기념품 쇼핑은 물론 인근에서 냐짱 명물 넴느엉과 어묵 국수를 맛볼 수 있습니다. 소액의 VND 현금을 준비하면 편리합니다."
          }
        }
      ]
    },
    {
      id: "itinerary-8h",
      duration: "8h",
      title: {
        vi: "8 Giờ: Suối Khoáng Bùn Nóng I-Resort & Chùa Long Sơn",
        en: "8 Hours: I-Resort Mineral Mud Bath & Long Son Giant Buddha",
        zh: "8小时：I-Resort 矿物泥浆水疗与隆山寺大白佛",
        kr: "8시간: I-Resort 미네랄 머드 온천 & 롱선사 대불상"
      },
      safeReturnNotice: {
        vi: "Khoảng cách Cam Ranh - Nha Trang là 50km. Bắt buộc lên xe về cảng trước 14:30.",
        en: "Distance is 50km. Strictly required to board return taxi by 14:30.",
        zh: "距港口约50公里，车程约1小时。务必于 14:30 前乘车返航。",
        kr: "항구까지 50km 거리입니다. 14:30 이전에는 반드시 복귀 차량에 탑승하세요."
      },
      stops: [
        {
          id: "stop-i-resort",
          name: {
            vi: "Khu Tắm Bùn Khoáng I-Resort Nha Trang",
            en: "I-Resort Mineral Springs & Mud Bath",
            zh: "I-Resort 矿物泥浆温泉度假区",
            kr: "I-Resort 천연 머드 온천 리조트"
          },
          time: "2.5h",
          distanceFromPort: "~52 km",
          address: {
            vi: "Tổ 19, Thôn Xuân Ngọc, Xã Vĩnh Ngọc, TP. Nha Trang, Khánh Hòa",
            en: "Group 19, Xuan Ngoc Village, Vinh Ngoc Commune, Nha Trang City, Khanh Hoa",
            zh: "越南庆和省芽庄市永玉社春玉村19组（I-Resort）",
            kr: "베트남 카인호아성 냐짱시 빈응옥면 쑤언응옥 마을 19구역 (I-Resort)"
          },
          lat: 12.2757,
          lng: 109.1667,
          mapUrl: "",
          images: [
            "/images/places/i-resort-mud.jpg",
            "/images/places/bai-dai-beach.jpg"
          ],
          desc: {
            vi: "Thư giãn ngâm bùn khoáng nóng tự nhiên giúp tái tạo năng lượng sau chuỗi ngày đi biển.",
            en: "Rejuvenate in natural therapeutic warm mineral mud pools.",
            zh: "在群山环抱的热带园林中体验温热天然矿泥浴，舒缓航海疲惫。",
            kr: "자연 속에서 즐기는 따뜻한 미네랄 머드 스파로 피로 회복."
          },
          summary: {
            vi: "Nằm ẩn mình giữa thung lũng xanh yên tĩnh bên bờ sông Cái, I-Resort sở hữu hệ thống bồn đá ngâm bùn khoáng nóng tự nhiên, hồ nước khoáng nóng, thác nước massage và công viên nước khoáng. Có sẵn dịch vụ thuê đồ bơi, khăn tắm và tủ khóa an toàn cho hành khách tàu biển.",
            en: "Nestled in a tranquil green valley along the Cai River, I-Resort offers warm therapeutic natural mineral mud baths in handcrafted stone pools, hot spring waterfalls, and hydrotherapy pools. Swimwear rental, towels, and secure lockers are available on site.",
            zh: "坐落在丐河畔静谧山谷中的 I-Resort 度假区，拥有天然石砌热矿泥浴池、温泉瀑布与水疗按摩池，非常适合邮轮旅客放松身心。园区提供泳衣租赁、毛巾与安全储物柜服务。",
            kr: "까이강변의 한적한 계곡에 자리한 I-Resort는 천연 미네랄 머드 스파, 온천 폭포, 수치료 풀을 갖춘 힐링 리조트입니다. 현장에서 수영복 대여, 타월 및 개인 라커를 편리하게 이용할 수 있습니다."
          }
        },
        {
          id: "stop-long-son",
          name: {
            vi: "Chùa Long Sơn & Tượng Kim Thân Phật Tổ",
            en: "Long Son Pagoda & White Giant Buddha",
            zh: "隆山寺与大白佛像",
            kr: "롱선사 & 거대 백불상"
          },
          time: "1.0h",
          distanceFromPort: "~46 km",
          address: {
            vi: "22 Đường 23 Tháng 10, Phường Phương Sơn, TP. Nha Trang, Khánh Hòa",
            en: "22 23 Thang 10 Street, Phuong Son Ward, Nha Trang City, Khanh Hoa",
            zh: "越南庆和省芽庄市芳山坊10月23日路22号",
            kr: "베트남 카인호아성 냐짱시 프엉선동 23월10일로 22번지"
          },
          lat: 12.2508,
          lng: 109.1806,
          mapUrl: "",
          images: [
            "/images/places/long-son-buddha.jpg",
            "/images/places/ponagar-towers.jpg"
          ],
          desc: {
            vi: "Ngôi chùa cổ kính hơn 100 năm tuổi với pho tượng Phật trắng khổng lồ nhìn ra toàn cảnh Nha Trang.",
            en: "Century-old Buddhist pagoda with a panoramic view of Nha Trang city.",
            zh: "拥有百年历史的禅寺，登上山顶眺望整个海滨城市的壮阔全景。",
            kr: "100년 역사의 고찰로 정상에서 냐짱 시내 전경을 한눈에 감상."
          },
          summary: {
            vi: "Được xây dựng từ cuối thế kỷ XIX dưới chân đồi Trại Thủy, Chùa Long Sơn nổi bật với pho tượng Kim Thân Phật Tổ màu trắng cao 24m tọa thiền trên đài sen đỉnh đồi (leo 193 bậc đá). Từ đỉnh đồi, du khách có thể thu trọn vào tầm mắt toàn cảnh thành phố biển và vịnh Nha Trang.",
            en: "Built in the late 19th century at the foot of Trai Thuy Hill, Long Son Pagoda is crowned by a 24-meter-tall white seated Buddha statue atop a lotus pedestal (193 stone steps). The hilltop terrace rewards visitors with breathtaking panoramic views over Nha Trang city and bay.",
            zh: "始建于19世纪末的隆山寺坐落于翠水山脚，沿193级石阶登上山顶即可瞻仰高24米的白色莲座大佛，并俯瞰芽庄市区与海湾的壮丽全景。",
            kr: "19세기 말에 건립된 롱선사는 193개의 돌계단을 오르면 만날 수 있는 높이 24m의 거대 백불상으로 유명합니다. 정상 전망대에서는 냐짱 시내와 바다를 한눈에 조망할 수 있습니다."
          }
        }
      ]
    }
  ],

  // 5. Large Communication Phrase Cards
  phraseCards: [
    {
      id: "p1",
      vietnamese: "LÀM ƠN ĐƯA TÔI VỀ CẢNG QUỐC TẾ CAM RANH",
      phonetic: "Lam un dua toy veh Cang Quoc Teh Cam Ranh",
      meaning: {
        en: "Please take me back to Cam Ranh International Port",
        zh: "请带我回金兰国际港",
        kr: "깜라인 국제 항구로 데려다주세요"
      },
      speechText: "Làm ơn đưa tôi về Cảng Quốc tế Cam Ranh",
      category: "urgent"
    },
    {
      id: "p2",
      vietnamese: "BAO NHIÊU TIỀN?",
      phonetic: "Bow nyew tyen?",
      meaning: {
        en: "How much does this cost?",
        zh: "这个多少钱？",
        kr: "얼마인가요?"
      },
      speechText: "Bao nhiêu tiền?",
      category: "shopping"
    },
    {
      id: "p3",
      vietnamese: "LÀM ƠN BẬT ĐỒNG HỒ TAXI",
      phonetic: "Lam un but dong ho taxi",
      meaning: {
        en: "Please turn on the taxi meter",
        zh: "请打表（打表计价）",
        kr: "택시 미터기를 켜주세요"
      },
      speechText: "Làm ơn bật đồng hồ taxi",
      category: "transport"
    },
    {
      id: "p4",
      vietnamese: "TÔI KHÔNG ĂN CAY ĐƯỢC",
      phonetic: "Toy khom an cay duoc",
      meaning: {
        en: "No spicy food, please",
        zh: "请不要放辣椒",
        kr: "맵지 않게 해주세요"
      },
      speechText: "Tôi không ăn cay được",
      category: "dining"
    },
    {
      id: "p5",
      vietnamese: "TÔI BỊ DỊ ỨNG HẢI SẢN",
      phonetic: "Toy bee zee oong high san",
      meaning: {
        en: "I am allergic to seafood",
        zh: "我对海鲜过敏",
        kr: "해산물 알레르기가 있습니다"
      },
      speechText: "Tôi bị dị ứng hải sản",
      category: "dining"
    },
    {
      id: "p6",
      vietnamese: "CẢM ƠN VÀ TẠM BIỆT!",
      phonetic: "Cam un va tam byet!",
      meaning: {
        en: "Thank you and goodbye!",
        zh: "谢谢，再见！",
        kr: "감사합니다, 안녕히 계세요!"
      },
      speechText: "Cảm ơn và tạm biệt!",
      category: "general"
    }
  ],

  // 6. Offline Currency Exchange Rates
  currencyRates: {
    USD: 25400,
    CNY: 3500,
    KRW: 18.2
  },

  // 7. SOS Hotline Directory & Return Port Card
  returnPortCard: {
    title: "LÀM ƠN ĐƯA TÔI VỀ CẢNG QUỐC TẾ CAM RANH",
    portNameEn: "CAM RANH INTERNATIONAL PORT (CRIP)",
    address: "Cảng Quốc tế Cam Ranh, Bán đảo Cam Ranh, TP. Cam Ranh, Tỉnh Khánh Hòa",
    driverNotice: "Tài xế taxi lưu ý: Đi đúng tuyến quy định từ điểm đầu vào Bán đảo (12.020253, 109.215189) thẳng vào Cảng Quốc tế Cam Ranh (11.882204, 109.226772)",
    contactPhone: "+84 258 3858 888",
    securityPhone: "+84 912 345 678"
  },

  // 7a. Admin-Configured SOS Guided Map Destination (Official Inbound Port Access Route)
  sosDestination: {
    enabled: true,
    name: {
      vi: "Điểm Tập Kết & Trực Ban An Ninh — Cảng Quốc tế Cam Ranh",
      en: "Port Security Assembly & Assistance Point — Cam Ranh International Port",
      zh: "港口安全应急集合与援助点 — 金兰国际港",
      kr: "항구 보안 긴급 집결 및 지원소 — 깜라인 국제항"
    },
    address: {
      vi: "Cảng Quốc tế Cam Ranh, Bán đảo Cam Ranh, TP. Cam Ranh, Tỉnh Khánh Hòa",
      en: "Cam Ranh International Port, Cam Ranh Peninsula, Cam Ranh City, Khanh Hoa Province",
      zh: "越南庆和省金兰市金兰半岛金兰国际港",
      kr: "베트남 카인호아성 깜라인시 깜라인 반도 깜라인 국제항"
    },
    entryLat: 12.020253,
    entryLng: 109.215189,
    lat: 11.882204,
    lng: 109.226772,
    mapUrl: "https://www.google.com/maps/dir/12.020253,109.215189/11.882204,109.226772/@11.9425846,109.1573122,24837m/data=!3m2!1e3!4b1!4m6!4m5!1m1!4e1!1m1!4e1!3e0?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D",
    photoUrl: "/images/places/poi-shuttle.jpg",
    instructions: {
      vi: "Tất cả phương tiện đi từ bên ngoài vào Cảng Quốc tế Cam Ranh bắt buộc đi theo tuyến đường quy định từ điểm đầu vào Bán đảo (12.020253, 109.215189) thẳng tới Cảng (11.882204, 109.226772). Bấm nút dẫn đường bên dưới để mở đúng lộ trình chuẩn trên Google Maps.",
      en: "All vehicles entering Cam Ranh International Port from outside must follow the official designated port access route from the peninsula gateway (12.020253, 109.215189) directly to the Port (11.882204, 109.226772). Tap the button below to launch the exact official route in Google Maps.",
      zh: "所有从外部前往金兰国际港的车辆必须按照指定官方进港路线，从半岛入口点（12.020253, 109.215189）直达港口（11.882204, 109.226772）。请点击下方按钮在谷歌地图中打开标准路线。",
      kr: "외부에서 깜라인 국제항으로 진입하는 모든 차량은 지정된 공식 진입 경로인 반도 진입점(12.020253, 109.215189)을 경유하여 항구(11.882204, 109.226772)로 직진해야 합니다. 아래 버튼을 눌러 구글 지도에서 공식 경로를 바로 확인하세요."
    }
  },

  // 7b. Direct SOS Live Chat Channel (Supabase Realtime + Discord Auto-Notify + WhatsApp/Zalo 1-Tap)
  sosChat: {
    enabled: true,
    whatsappNumber: "84912345678",
    zaloNumber: "0912345678",
    discordNotifyEnabled: true,
    dutyOfficerName: {
      vi: "Trực ban An ninh Cảng CRIP (24/7)",
      en: "CRIP Port Duty Officer (24/7)",
      zh: "金兰国际港24小时值班安全员",
      kr: "깜라인 국제항 24시간 당직 보안요원"
    },
    welcomeMessage: {
      vi: "Xin chào! Bạn đang kết nối trực tiếp với Trực ban Cảng Quốc tế Cam Ranh. Hãy nhắn tin hoặc gửi vị trí GPS để chúng tôi hỗ trợ ngay lập tức.",
      en: "Hello! You are connected directly to the Cam Ranh International Port Duty Officer. Send a message or share your GPS location for immediate assistance.",
      zh: "您好！您已直接连线金兰国际港值班安全员。请发送消息或共享GPS位置，我们将立即为您提供协助。",
      kr: "안녕하세요! 깜라인 국제항 당직 보안요원과 직접 연결되었습니다. 메시지나 GPS 위치를 보내주시면 즉시 도와드리겠습니다."
    }
  },
  sosChatSessions: [],

  emergencyContacts: [
    {
      id: "sec",
      role: {
        vi: "Trực ban An ninh Cảng (24/7)",
        en: "Port Security Duty Desk (24/7)",
        zh: "港口安全值班室 (24小时)",
        kr: "항구 보안 종합상황실 (24시간)"
      },
      phone: "+84 258 3858 888"
    },
    {
      id: "med",
      role: {
        vi: "Cấp cứu Y tế Cảng",
        en: "Port Medical Emergency",
        zh: "港口医疗急救",
        kr: "항구 응급 의료"
      },
      phone: "115"
    },
    {
      id: "agent",
      role: {
        vi: "Đại lý Hàng hải Hãng tàu (Port Agent)",
        en: "Cruise Ship Port Agent",
        zh: "游轮港口代理",
        kr: "선사 항만 대리점"
      },
      phone: "+84 905 123 456"
    },
    {
      id: "police",
      role: {
        vi: "Cảnh sát Du lịch Khánh Hòa",
        en: "Khanh Hoa Tourist Police",
        zh: "旅游警察热线",
        kr: "관광 경찰 핫라인"
      },
      phone: "+84 258 3528 000"
    }
  ],

  // 7b. Safety Incident Reports (Photo + GPS) & Customer Feedbacks synced via Supabase
  safetyReports: [],
  feedbacks: [],

  // 7c. AI Passenger Chatbot (Gemini + Google Search Grounding + Admin-Trained Knowledge Base)
  chatbot: {
    enabled: true,
    enableWebSearch: true,
    assistantName: {
      vi: "Trợ lý AI Cảng Cam Ranh",
      en: "CRIP AI Assistant",
      zh: "金兰国际港 AI 助手",
      kr: "깜라인 국제항 AI 도우미"
    },
    welcomeMessage: {
      vi: "Xin chào! Tôi là Trợ lý AI của Cảng Quốc tế Cam Ranh. Hãy hỏi tôi về giờ về tàu, Wi-Fi, xe Shuttle, giá Taxi, tiện ích cảng hoặc thông tin du lịch Cam Ranh – Nha Trang!",
      en: "Hello! I'm the Cam Ranh International Port AI Assistant. Ask me about All Aboard time, Wi-Fi, free Shuttle, Taxi fares, terminal facilities, or Cam Ranh – Nha Trang travel tips!",
      zh: "您好！我是金兰国际港 AI 助手。欢迎向我咨询登船截止时间、免费 Wi-Fi、穿梭巴士、出租车参考价、航站楼设施或金兰与芽庄旅游信息！",
      kr: "안녕하세요! 깜라인 국제항 AI 도우미입니다. 승선 마감 시간, 무료 Wi-Fi, 셔틀버스, 택시 요금, 터미널 시설 또는 깜라인·냐짱 여행 정보를 무엇이든 물어보세요!"
    },
    systemInstruction:
      "Bạn là Trợ lý AI chính thức của Cảng Quốc tế Cam Ranh (Cam Ranh International Port - CRIP). Luôn trả lời lịch sự, súc tích, dễ đọc trên điện thoại và dùng đúng ngôn ngữ hành khách đang chọn. Ưu tiên tuyệt đối dữ liệu chính thức của Cảng và các câu trả lời do Ban Quản lý Cảng huấn luyện. Với các câu hỏi mở bên ngoài (thời tiết, ẩm thực, địa điểm tham quan, đổi tiền, giao thông Cam Ranh - Nha Trang...), hãy tra cứu thông tin trực tuyến mới nhất và luôn nhắc du khách quay về cảng trước giờ All Aboard.",
    suggestedQuestions: [
      {
        id: "sq-1",
        text: {
          vi: "Mấy giờ phải quay lại tàu?",
          en: "What time is All Aboard?",
          zh: "最晚几点必须返回游轮？",
          kr: "몇 시까지 배로 돌아가야 하나요?"
        }
      },
      {
        id: "sq-2",
        text: {
          vi: "Wi-Fi miễn phí & xe Shuttle đi đâu?",
          en: "Free Wi-Fi & Shuttle bus info?",
          zh: "免费 Wi-Fi 密码和穿梭巴士怎么坐？",
          kr: "무료 Wi-Fi와 셔틀버스 안내?"
        }
      },
      {
        id: "sq-3",
        text: {
          vi: "Giá taxi đi Nha Trang bao nhiêu?",
          en: "How much is a taxi to Nha Trang?",
          zh: "去芽庄打车多少钱？",
          kr: "냐짱까지 택시 요금이 얼마인가요?"
        }
      },
      {
        id: "sq-4",
        text: {
          vi: "Gợi ý ăn uống, tham quan gần cảng?",
          en: "Best food & places near the port?",
          zh: "港口附近有什么美食和景点？",
          kr: "항구 근처 맛집과 추천 명소는?"
        }
      }
    ],
    knowledgeBase: [
      {
        id: "kb-1",
        enabled: true,
        question: {
          vi: "Quy định mang hàng miễn thuế và giấy tờ khi tái nhập tàu",
          en: "Customs, duty-free & documents when re-boarding the ship",
          zh: "重新登船时的证件与免税购物规定",
          kr: "재승선 시 서류 및 면세 쇼핑 규정"
        },
        keywords:
          "hải quan, miễn thuế, mua sắm, rượu, thuốc lá, giấy tờ, hộ chiếu, seapass, customs, duty free, alcohol, shopping, passport, 免税, 海关, 护照, 면세, 세관, 여권",
        answer: {
          vi: "Quý khách vui lòng mang theo thẻ lên tàu (SeaPass) và hộ chiếu/bản sao hộ chiếu khi qua cổng kiểm soát an ninh. Các mặt hàng chất lỏng, rượu hoặc đặc sản mua tại nhà ga miễn thuế cần giữ nguyên hóa đơn và tuân thủ quy định an ninh của hãng tàu.",
          en: "Please carry your cruise boarding card (SeaPass) and passport/copy at security checkpoints. Keep receipts for duty-free alcohol, liquids, and souvenirs, and follow your cruise line's boarding rules.",
          zh: "通过港口安检时请随身携带登船房卡（SeaPass）及护照/复印件。在免税店购买的酒类、液体及特产请保留小票，并遵守邮轮公司的登船安检规定。",
          kr: "보안 검색대 통과 시 크루즈 승선 카드(SeaPass)와 여권(또는 사본)을 지참해 주세요. 면세 주류·액체류·기념품은 영수증을 보관하고 선사의 승선 규정을 따라주세요."
        }
      },
      {
        id: "kb-2",
        enabled: true,
        question: {
          vi: "Đón xe công nghệ (Grab) hoặc xe đặt riêng ở đâu?",
          en: "Where to meet Grab or a private car outside the port?",
          zh: "在哪里乘坐网约车 (Grab) 或预约专车？",
          kr: "그랩(Grab) 또는 예약 차량은 어디서 타나요?"
        },
        keywords:
          "grab, xe công nghệ, xe ngoài, đón xe, cổng 2, cổng kiểm soát, private car, pickup, gate 2, 网约车, 专车, 2号门, 그랩, 픽업, 제2검문소, 게이트",
        answer: {
          vi: "Vì khu vực cầu tàu thuộc vùng kiểm soát an ninh hàng hải, xe công nghệ (Grab) và xe cá nhân không đăng ký trước sẽ đón khách ngoài Cổng kiểm soát số 2. Quý khách vui lòng lên xe Shuttle Bus miễn phí của Cảng để di chuyển ra Cổng số 2.",
          en: "Because the pier is a restricted maritime security zone, Grab and unregistered private cars pick up passengers outside Security Gate 2. Please take the Port's complimentary Shuttle Bus directly to Gate 2.",
          zh: "由于码头泊位属于海事安保管制区，网约车（Grab）及未报备私家车需在2号安检门外接送旅客。请乘坐港口免费穿梭巴士前往2号门。",
          kr: "선석 구역은 보안 통제 구역이므로 그랩(Grab) 및 미등록 개인 차량은 제2검문소 외부에서 탑승 가능합니다. 항구 무료 셔틀버스를 타고 제2검문소로 이동해 주세요."
        }
      },
      {
        id: "kb-3",
        enabled: true,
        question: {
          vi: "Thanh toán bằng thẻ tín dụng hay tiền mặt VND?",
          en: "Should I use credit card or VND cash in Cam Ranh & Nha Trang?",
          zh: "在金兰和芽庄使用信用卡还是越南盾现金？",
          kr: "깜라인·냐짱에서 신용카드와 현금(VND) 결제 안내"
        },
        keywords:
          "tiền mặt, thẻ tín dụng, visa, mastercard, thanh toán, đổi tiền, atm, vnd, usd, cash, credit card, payment, exchange, 现金, 刷卡, 兑换, 현금, 카드, 환전",
        answer: {
          vi: "Các trung tâm thương mại, nhà hàng lớn và cửa hàng miễn thuế chấp nhận thẻ Visa/Mastercard. Khi đi chợ địa phương (Chợ Đầm), quán ăn đường phố và taxi, quý khách nên đổi sẵn một ít tiền mặt VND tại quầy Đổi ngoại tệ / ATM ngay trong nhà ga cảng.",
          en: "Major malls, restaurants, and duty-free shops accept Visa/Mastercard. For local markets (Dam Market), street food, and taxis, we recommend exchanging some VND cash at the Currency Exchange / ATM inside the terminal.",
          zh: "大型商场、餐厅和免税店支持 Visa/Mastercard；但在当地市场（如达姆市场）、街头小吃和出租车消费时，建议先在港口航站楼内的换汇处或 ATM 准备少量越南盾现金。",
          kr: "대형 쇼핑몰, 레스토랑, 면세점에서는 Visa/Mastercard 결제가 가능합니다. 재래시장(담 시장), 길거리 음식, 택시 이용 시 터미널 내 환전소나 ATM에서 소액의 VND 현금을 준비해 주세요."
        }
      }
    ]
  },

  // 8. Multilingual Dictionary (VI, EN, ZH, KR)
  dictionary: {
    appTitle: {
      vi: "CẨM NANG THÔNG MINH CRIP",
      en: "CRIP SMART GUIDE",
      zh: "金兰国际港智能向导",
      kr: "깜라인 국제항 스마트 가이드"
    },
    shipStatusTitle: {
      vi: "TRẠNG THÁI CHUYẾN TÀU",
      en: "VOYAGE STATUS",
      zh: "游轮动态信息",
      kr: "크루즈 운항 정보"
    },
    allAboard: {
      vi: "GIỜ TẤT CẢ VỀ TÀU (ALL ABOARD)",
      en: "ALL ABOARD TIME",
      zh: "登船截止时间 (ALL ABOARD)",
      kr: "승선 마감 시간 (ALL ABOARD)"
    },
    countdownHours: {
      vi: "giờ",
      en: "hrs",
      zh: "小时",
      kr: "시간"
    },
    countdownMins: {
      vi: "phút",
      en: "mins",
      zh: "分钟",
      kr: "분"
    },
    countdownSecs: {
      vi: "giây",
      en: "secs",
      zh: "秒",
      kr: "초"
    },
    remind60Min: {
      vi: "Nhắc tôi trước 60 phút",
      en: "Remind 60m before",
      zh: "提前60分钟提醒",
      kr: "60분 전 알림 설정"
    },
    remindedText: {
      vi: "Đã bật nhắc nhở",
      en: "Reminder set",
      zh: "已设置提醒",
      kr: "알림 설정 완료"
    },
    tabTour: {
      vi: "Đi Theo Tour Hãng Tàu",
      en: "Ship Excursion Tour",
      zh: "参加游轮岸上团",
      kr: "선사 주최 단체 관광"
    },
    tabFree: {
      vi: "Đi Tự Túc (Shuttle & Taxi)",
      en: "Independent (Shuttle & Taxi)",
      zh: "自由行（穿梭车与出租车）",
      kr: "개별 자유 여행 (셔틀 & 택시)"
    },
    terminalMapTitle: {
      vi: "BẢN ĐỒ NHÀ GA CẢNG TƯƠNG TÁC",
      en: "INTERACTIVE TERMINAL MAP",
      zh: "港口航站楼全景导览图",
      kr: "인터랙티브 여객 터미널 안내도"
    },
    filterAll: {
      vi: "Tất cả",
      en: "All",
      zh: "全部",
      kr: "전체"
    },
    filterCurrency: {
      vi: "ATM / Đổi tiền",
      en: "ATM / Currency",
      zh: "取款/兑换",
      kr: "ATM / 환전"
    },
    filterSim: {
      vi: "SIM 4G",
      en: "4G SIM",
      zh: "流量卡",
      kr: "4G 유심"
    },
    filterMedical: {
      vi: "Y tế",
      en: "Medical",
      zh: "医疗急救",
      kr: "의료실"
    },
    filterDutyfree: {
      vi: "Miễn thuế",
      en: "Duty Free",
      zh: "免税特产",
      kr: "면세점"
    },
    filterWc: {
      vi: "Nhà vệ sinh",
      en: "Restrooms",
      zh: "洗手间",
      kr: "화장실"
    },
    filterShuttle: {
      vi: "Shuttle Bus",
      en: "Shuttle",
      zh: "穿梭车",
      kr: "셔틀버스"
    },
    itinerariesTitle: {
      vi: "GỢI Ý LỊCH TRÌNH KHÁM PHÁ THEO GIỜ",
      en: "EXPLORATION ITINERARIES BY TIME",
      zh: "按可用时间推荐行程",
      kr: "시간대별 추천 관광 일정"
    },
    phrasesTitle: {
      vi: "THẺ GIAO TIẾP TIẾNG VIỆT HÀNH TRÌNH",
      en: "VIETNAMESE TRAVEL PHRASES",
      zh: "常用越南语沟通实用卡片",
      kr: "베트남어 서바이벌 대화 카드"
    },
    speakButton: {
      vi: "Phát âm tiếng Việt",
      en: "Speak Vietnamese",
      zh: "越南语朗读",
      kr: "베트남어 발음 듣기"
    },
    currencyTitle: {
      vi: "MÁY TÍNH ĐỔI TIỀN NGOẠI TUYẾN",
      en: "OFFLINE CURRENCY CONVERTER",
      zh: "离线货币快捷计算器",
      kr: "오프라인 환율 계산기"
    },
    wifiCopySuccess: {
      vi: "Đã sao chép mật khẩu Wi-Fi!",
      en: "Wi-Fi password copied!",
      zh: "Wi-Fi密码已复制！",
      kr: "와이파이 비밀번호가 복사되었습니다!"
    },
    surveyTitle: {
      vi: "KHẢO SÁT TRẢI NGHIỆM 30 GIÂY",
      en: "30-SECOND EXPERIENCE SURVEY",
      zh: "30秒快速体验满意度评价",
      kr: "30초 간편 만족도 설문조사"
    },
    submitFeedback: {
      vi: "Gửi Đánh Giá",
      en: "Submit Feedback",
      zh: "提交评价",
      kr: "평가 제출"
    },
    sosButton: {
      vi: "SOS KHẨN CẤP",
      en: "EMERGENCY SOS",
      zh: "紧急救援 SOS",
      kr: "긴급 구조 SOS"
    },
    takeMeBackBtn: {
      vi: "ĐƯA TÔI VỀ CẢNG",
      en: "TAKE ME BACK TO PORT",
      zh: "带我回码头",
      kr: "항구로 데려다주세요"
    },
    adminLink: {
      vi: "Quản trị viên Cảng",
      en: "Port Admin Center",
      zh: "港口管理中心",
      kr: "항만 관리자 센터"
    },
    navShip: {
      vi: "Tàu & Wi-Fi",
      en: "Ship & Wi-Fi",
      zh: "游轮与Wi-Fi",
      kr: "선박·Wi-Fi"
    },
    navLogistics: {
      vi: "Di chuyển",
      en: "Transport",
      zh: "交通出行",
      kr: "교통·택시"
    },
    navMap: {
      vi: "Bản đồ",
      en: "Port Map",
      zh: "港口地图",
      kr: "터미널 지도"
    },
    navItinerary: {
      vi: "Lịch trình",
      en: "Itineraries",
      zh: "推荐行程",
      kr: "추천 일정"
    },
    navPhrases: {
      vi: "Thẻ nói",
      en: "Phrases",
      zh: "常用语",
      kr: "회화 카드"
    },
    navCurrency: {
      vi: "Đổi tiền",
      en: "Currency",
      zh: "汇率换算",
      kr: "환율 계산"
    },
    navFeedback: {
      vi: "Khảo sát",
      en: "Survey",
      zh: "评价反馈",
      kr: "설문조사"
    },
    navSafety: {
      vi: "An toàn & SOS",
      en: "Safety & SOS",
      zh: "安全与求救",
      kr: "안전 · SOS"
    },
    sosBoardTitle: {
      vi: "BẢNG GỌI KHẨN CẤP SOS 24/7",
      en: "24/7 EMERGENCY SOS CALL BOARD",
      zh: "24/7 紧急救援一键呼叫板",
      kr: "24시간 긴급 SOS 직통 전화"
    },
    sosCallNow: {
      vi: "Gọi ngay",
      en: "Call Now",
      zh: "立即拨打",
      kr: "바로 전화"
    },
    safetyReportTitle: {
      vi: "BÁO CÁO AN TOÀN (ẢNH + GPS)",
      en: "SAFETY REPORT (PHOTO + GPS)",
      zh: "安全隐患上报（照片 + GPS）",
      kr: "안전 신고 (사진 + GPS)"
    },
    safetyTakePhoto: {
      vi: "Chụp ảnh hiện trường",
      en: "Take Photo",
      zh: "现场拍照",
      kr: "현장 사진 촬영"
    },
    safetyChoosePhoto: {
      vi: "Chọn từ thư viện",
      en: "Choose Photo",
      zh: "从相册选择",
      kr: "앨범에서 선택"
    },
    safetyGetGps: {
      vi: "Lấy tọa độ GPS hiện tại",
      en: "Get Current GPS Location",
      zh: "获取当前 GPS 定位",
      kr: "현재 GPS 위치 가져오기"
    },
    safetySubmitBtn: {
      vi: "Gửi Báo Cáo An Toàn",
      en: "Submit Safety Report",
      zh: "提交安全报告",
      kr: "안전 신고 제출"
    },
    safetySubmitSuccess: {
      vi: "Đã gửi báo cáo an toàn tới Ban Điều hành Cảng!",
      en: "Safety report sent to Port Operations!",
      zh: "安全报告已发送至港口运营中心！",
      kr: "항만 운영센터에 안전 신고가 접수되었습니다!"
    },
    footerCopyright: {
      vi: "© 2026 Cảng Quốc tế Cam Ranh (CRIP).",
      en: "© 2026 Cam Ranh International Port (CRIP).",
      zh: "© 2026 金兰国际港 (CRIP).",
      kr: "© 2026 깜라인 국제항 (CRIP)."
    },
    navAriaLabel: {
      vi: "Danh mục chức năng hành khách",
      en: "Passenger features navigation",
      zh: "旅客功能导航",
      kr: "승객 기능 메뉴"
    },
    bottomBarAriaLabel: {
      vi: "Khẩn cấp và hồi cảng",
      en: "Emergency and return to port",
      zh: "紧急求救与返回码头",
      kr: "긴급 구조 및 항구 복귀"
    },
    allAboardPassed: {
      vi: "⚠️ ĐÃ HẾT GIỜ TẬP TRUNG (ALL ABOARD) — VUI LÒNG GỌI NGAY SOS!",
      en: "⚠️ ALL ABOARD TIME HAS PASSED — PLEASE CALL SOS IMMEDIATELY!",
      zh: "⚠️ 登船截止时间已过 — 请立即拨打 SOS 热线！",
      kr: "⚠️ 승선 마감 시간이 지났습니다 — 즉시 SOS로 연락하세요!"
    },
    wifiTitle: {
      vi: "Wi-Fi Nhà Ga Cảng Miễn Phí",
      en: "Free Terminal Wi-Fi",
      zh: "航站楼免费 Wi-Fi",
      kr: "터미널 무료 Wi-Fi"
    },
    wifiPasswordLabel: {
      vi: "Mật khẩu",
      en: "Password",
      zh: "密码",
      kr: "비밀번호"
    },
    wifiCopyBtn: {
      vi: "Chạm chép Pass",
      en: "Copy Password",
      zh: "复制密码",
      kr: "비밀번호 복사"
    },
    wifiCopiedShort: {
      vi: "Đã sao chép!",
      en: "Copied!",
      zh: "已复制！",
      kr: "복사 완료!"
    },
    freeBadge: {
      vi: "MIỄN PHÍ",
      en: "FREE",
      zh: "免费",
      kr: "무료"
    },
    shuttleFrequencyLabel: {
      vi: "Tần suất",
      en: "Frequency",
      zh: "发车间隔",
      kr: "운행 간격"
    },
    shuttleMinsPerTrip: {
      vi: "phút/chuyến",
      en: "mins/trip",
      zh: "分钟/班",
      kr: "분 간격"
    },
    shuttleRouteLabel: {
      vi: "Lộ trình",
      en: "Route",
      zh: "路线",
      kr: "노선"
    },
    taxiTableTitle: {
      vi: "BẢNG GIÁ TAXI NIÊM YẾT CHÍNH HÃNG",
      en: "OFFICIAL LISTED TAXI FARES",
      zh: "官方公示出租车参考价目表",
      kr: "공식 지정 택시 요금표"
    },
    taxiFixedNhaTrang: {
      vi: "Trọn gói đi Nha Trang (~45km)",
      en: "Flat rate to Nha Trang (~45km)",
      zh: "芽庄市区一口价（约45公里）",
      kr: "냐짱 시내 정액 요금 (~45km)"
    },
    taxiFixedCamRanh: {
      vi: "Trọn gói đi TP. Cam Ranh (~20km)",
      en: "Flat rate to Cam Ranh City (~20km)",
      zh: "金兰市区一口价（约20公里）",
      kr: "깜라인 시내 정액 요금 (~20km)"
    },
    tourNotesTitle: {
      vi: "LƯU Ý DÀNH CHO KHÁCH ĐOÀN:",
      en: "IMPORTANT NOTES FOR TOUR PASSENGERS:",
      zh: "岸上游团队游客注意事项：",
      kr: "단체 관광 승객 유의사항:"
    },
    tourNote1: {
      vi: "Mang theo thẻ bài lên tàu (SeaPass card) và hộ chiếu khi rời tàu.",
      en: "Carry your cruise boarding card (SeaPass) and passport when going ashore.",
      zh: "离船时请随身携带登船房卡（SeaPass）及护照。",
      kr: "하선 시 크루즈 승선 카드(SeaPass)와 여권을 반드시 지참하세요."
    },
    tourNote2: {
      vi: "Tập trung tại Bãi đỗ xe số 1 & 2 trước giờ xuất phát 15 phút.",
      en: "Gather at Bus Parking Areas 1 & 2 at least 15 minutes before departure.",
      zh: "请至少提前15分钟在1号和2号大巴停车场集合。",
      kr: "출발 15분 전까지 1·2번 버스 주차장에 집결해 주세요."
    },
    tourNote3: {
      vi: "Liên hệ trưởng đoàn hoặc đại lý cảng (+84 905 123 456) nếu bị lạc đoàn.",
      en: "Contact your tour leader or Port Agent (+84 905 123 456) if separated from the group.",
      zh: "如与团队走散，请联系领队或港口代理（+84 905 123 456）。",
      kr: "일행과 떨어진 경우 가이드 또는 항만 대리점(+84 905 123 456)으로 연락하세요."
    },
    mapTapHint: {
      vi: "Chạm điểm để xem chi tiết",
      en: "Tap a pin for details",
      zh: "点击图标查看详情",
      kr: "아이콘을 눌러 상세 확인"
    },
    itineraryFreeExplore: {
      vi: "Tự do khám phá",
      en: "Self-Guided",
      zh: "自由探索",
      kr: "자유 여행"
    },
    phraseTapSpeakHint: {
      vi: "Bấm loa để phát âm",
      en: "Tap speaker to play",
      zh: "点击喇叭播放发音",
      kr: "스피커를 눌러 발음 듣기"
    },
    speakingStatus: {
      vi: "Đang phát...",
      en: "Playing...",
      zh: "正在播放...",
      kr: "재생 중..."
    },
    currencyOfflineBadge: {
      vi: "100% Ngoại tuyến",
      en: "100% Offline",
      zh: "100% 离线可用",
      kr: "100% 오프라인"
    },
    currencyForeignLabel: {
      vi: "Số tiền ngoại tệ",
      en: "Foreign Amount",
      zh: "外币金额",
      kr: "외화 금액"
    },
    currencyAmountPlaceholder: {
      vi: "Nhập số tiền...",
      en: "Enter amount...",
      zh: "请输入金额...",
      kr: "금액을 입력하세요..."
    },
    currencyVndLabel: {
      vi: "Tương đương Việt Nam Đồng (VND):",
      en: "Equivalent in Vietnamese Dong (VND):",
      zh: "折合越南盾 (VND)：",
      kr: "베트남 동(VND) 환산 금액:"
    },
    feedbackDurationBadge: {
      vi: "30 Giây",
      en: "30 Secs",
      zh: "30秒",
      kr: "30초"
    },
    feedbackFacility: {
      vi: "Cơ sở vật chất nhà ga cảng",
      en: "Port Terminal Facilities",
      zh: "航站楼基础设施",
      kr: "항만 터미널 시설"
    },
    feedbackService: {
      vi: "Thái độ phục vụ & hướng dẫn",
      en: "Staff Service & Guidance",
      zh: "工作人员服务与引导",
      kr: "직원 친절도 및 안내"
    },
    feedbackSafety: {
      vi: "An ninh trật tự & xe đưa đón",
      en: "Security & Shuttle Transport",
      zh: "安全秩序与接驳交通",
      kr: "보안 및 셔틀 교통"
    },
    ratingHappy: {
      vi: "Hài lòng",
      en: "Satisfied",
      zh: "满意",
      kr: "만족"
    },
    ratingNeutral: {
      vi: "Bình thường",
      en: "Neutral",
      zh: "一般",
      kr: "보통"
    },
    ratingUnhappy: {
      vi: "Chưa hài lòng",
      en: "Unsatisfied",
      zh: "不满意",
      kr: "불만족"
    },
    feedbackCommentPlaceholder: {
      vi: "Góp ý thêm cho Cảng Quốc tế Cam Ranh (nếu có)...",
      en: "Additional suggestions for Cam Ranh International Port (optional)...",
      zh: "给金兰国际港的更多建议（选填）...",
      kr: "깜라인 국제항에 대한 추가 의견이 있으시면 남겨주세요 (선택)..."
    },
    feedbackThanksTitle: {
      vi: "CẢM ƠN QUÝ KHÁCH ĐÃ ĐÓNG GÓP Ý KIẾN!",
      en: "THANK YOU FOR YOUR FEEDBACK!",
      zh: "感谢您的宝贵意见！",
      kr: "소중한 의견을 남겨주셔서 감사합니다!"
    },
    feedbackThanksDesc: {
      vi: "Ý kiến của bạn là động lực để Cảng Quốc tế Cam Ranh nâng cao chất lượng phục vụ ngày một tốt hơn.",
      en: "Your feedback helps Cam Ranh International Port continuously improve our passenger experience.",
      zh: "您的反馈将帮助金兰国际港不断提升服务质量。",
      kr: "귀하의 의견은 깜라인 국제항의 서비스 품질을 높이는 데 큰 도움이 됩니다."
    },
    emergencyModalTitle: {
      vi: "SOS KHẨN CẤP & HỒI CẢNG",
      en: "EMERGENCY SOS & RETURN TO PORT",
      zh: "紧急救援 SOS 与返回码头",
      kr: "긴급 SOS 및 항구 복귀"
    },
    showToDriver: {
      vi: "ĐƯA CHO TÀI XẾ TAXI XEM",
      en: "SHOW THIS CARD TO TAXI DRIVER",
      zh: "请向出租车司机出示此卡片",
      kr: "택시 기사님께 이 화면을 보여주세요"
    },
    driverCardMeaning: {
      vi: "Thẻ địa chỉ tiếng Việt giúp tài xế đưa bạn về đúng Cảng Quốc tế Cam Ranh",
      en: "Vietnamese instruction card for local drivers: \"Please take me back to Cam Ranh International Port\"",
      zh: "越南语地址卡（供当地司机阅读）：“请带我返回金兰国际港”",
      kr: "현지 기사님용 베트남어 안내 카드: \"깜라인 국제항으로 데려다주세요\""
    },
    callPortOps: {
      vi: "Gọi Điều Hành Cảng",
      en: "Call Port Operations",
      zh: "呼叫港口调度",
      kr: "항만 운영실 전화"
    },
    callPortSecurity: {
      vi: "Gọi Trực Ban An Ninh",
      en: "Call Port Security",
      zh: "呼叫港口安保",
      kr: "항만 보안실 전화"
    },
    emergencyHotlinesTitle: {
      vi: "DANH BẠ KHẨN CẤP 24/7",
      en: "24/7 EMERGENCY HOTLINES",
      zh: "24小时紧急热线电话",
      kr: "24시간 긴급 연락처"
    },
    closeModal: {
      vi: "Đóng cửa sổ này",
      en: "Close",
      zh: "关闭窗口",
      kr: "닫기"
    },
    chatbotBadge: {
      vi: "AI + Tìm kiếm",
      en: "AI + Web",
      zh: "AI 联网问答",
      kr: "AI + 웹 검색"
    },
    chatbotBadgeOffline: {
      vi: "Tri thức Cảng",
      en: "Port Knowledge",
      zh: "港口知识库",
      kr: "항만 지식"
    },
    chatbotExpand: {
      vi: "Mở trò chuyện",
      en: "Open Chat",
      zh: "展开对话",
      kr: "채팅 열기"
    },
    chatbotCollapse: {
      vi: "Thu gọn",
      en: "Collapse",
      zh: "收起",
      kr: "접기"
    },
    chatbotSuggestedLabel: {
      vi: "Câu hỏi nhanh (chạm để hỏi ngay):",
      en: "Quick questions (tap to ask):",
      zh: "热门提问（点击立即咨询）：",
      kr: "빠른 질문 (눌러서 바로 질문):"
    },
    chatbotPlaceholder: {
      vi: "Hỏi về tàu, Wi-Fi, taxi, du lịch Cam Ranh...",
      en: "Ask about ship, Wi-Fi, taxi, Cam Ranh travel...",
      zh: "咨询游轮、Wi-Fi、出租车或金兰芽庄旅游...",
      kr: "선박, Wi-Fi, 택시, 깜라인·냐짱 여행을 물어보세요..."
    },
    chatbotSend: {
      vi: "Gửi",
      en: "Send",
      zh: "发送",
      kr: "전송"
    },
    chatbotThinking: {
      vi: "Trợ lý AI đang trả lời...",
      en: "AI Assistant is thinking...",
      zh: "AI 助手正在思考...",
      kr: "AI 도우미가 답변 작성 중..."
    },
    chatbotReset: {
      vi: "Cuộc trò chuyện mới",
      en: "New chat",
      zh: "重新开始",
      kr: "새 대화"
    },
    chatbotSourceWeb: {
      vi: "AI + Tra cứu trực tuyến",
      en: "AI + Live Web Search",
      zh: "AI + 实时联网搜索",
      kr: "AI + 실시간 웹 검색"
    },
    chatbotSourceAi: {
      vi: "Trợ lý AI Cảng",
      en: "Port AI Assistant",
      zh: "港口 AI 助手",
      kr: "항만 AI 도우미"
    },
    chatbotSourceTrained: {
      vi: "Huấn luyện bởi Ban Quản lý Cảng",
      en: "Trained by Port Management",
      zh: "港口管理方官方解答",
      kr: "항만 관리처 공식 학습 답변"
    },
    chatbotSourceCms: {
      vi: "Dữ liệu trực tiếp Cảng CRIP",
      en: "Live CRIP Port Data",
      zh: "金兰国际港实时数据",
      kr: "깜라인 국제항 실시간 정보"
    },
    chatbotSourcesLabel: {
      vi: "Nguồn tham khảo:",
      en: "Sources:",
      zh: "参考来源：",
      kr: "참고 출처:"
    },
    chatbotNoMatch: {
      vi: "Hiện tôi đang trả lời bằng dữ liệu nội bộ của Cảng (chế độ ngoại tuyến/chưa kích hoạt AI trực tuyến). Quý khách có thể hỏi về: giờ về tàu All Aboard, mật khẩu Wi-Fi, xe Shuttle miễn phí, giá Taxi, bản đồ tiện ích, lịch trình 4h/6h/8h, đổi tiền hoặc số khẩn cấp SOS!",
      en: "I'm currently answering from Port Knowledge (offline / local mode). You can ask me about: All Aboard time, free Wi-Fi password, Shuttle bus, Taxi fares, Terminal Map facilities, 4h/6h/8h itineraries, currency exchange, or 24/7 SOS hotlines!",
      zh: "当前正在使用港口本地知识库为您解答（离线/本地模式）。您可以咨询：登船截止时间、免费 Wi-Fi 密码、穿梭巴士、出租车价格、航站楼设施、4/6/8小时行程、汇率换算或24小时紧急热线！",
      kr: "현재 항만 자체 지식(오프라인/로컬 모드)으로 답변 중입니다. 승선 마감 시간, 무료 Wi-Fi 비밀번호, 셔틀버스, 택시 요금, 터미널 시설, 4/6/8시간 추천 일정, 환율 또는 24시간 SOS 연락처에 대해 질문해 보세요!"
    },
    poiRealPhotoLabel: {
      vi: "Hình ảnh thực tế tại Cảng",
      en: "Actual Location Photo",
      zh: "港口实景照片",
      kr: "현장 실제 사진"
    },
    poiZoomPhoto: {
      vi: "Chạm để phóng to ảnh",
      en: "Tap to zoom photo",
      zh: "点击放大照片",
      kr: "눌러서 사진 확대"
    },
    itineraryRouteMapTitle: {
      vi: "Bản đồ hướng dẫn tuyến tham quan",
      en: "Guided Route Map",
      zh: "行程路线导览地图",
      kr: "추천 일정 경로 안내 지도"
    },
    itineraryOpenFullRoute: {
      vi: "Mở toàn bộ lộ trình trên Google Maps",
      en: "Open Full Route in Google Maps",
      zh: "在谷歌地图打开完整路线",
      kr: "구글 지도에서 전체 경로 열기"
    },
    itineraryTapStopHint: {
      vi: "Bấm vào từng địa điểm để xem ảnh & tóm tắt",
      en: "Tap any stop for photos & overview",
      zh: "点击各景点查看照片与简介",
      kr: "각 장소를 눌러 사진과 상세 안내 보기"
    },
    itineraryAddressLabel: {
      vi: "Địa chỉ cụ thể",
      en: "Exact Address",
      zh: "具体地址",
      kr: "상세 주소"
    },
    itineraryCopyAddress: {
      vi: "Chép địa chỉ",
      en: "Copy Address",
      zh: "复制地址",
      kr: "주소 복사"
    },
    itineraryCopiedAddress: {
      vi: "Đã chép!",
      en: "Copied!",
      zh: "已复制！",
      kr: "복사됨!"
    },
    itineraryDirectionsBtn: {
      vi: "Chỉ đường Google Maps",
      en: "Google Maps Directions",
      zh: "谷歌地图导航",
      kr: "구글 지도 길찾기"
    },
    itineraryOverviewTitle: {
      vi: "Tóm tắt sơ lược địa điểm",
      en: "Place Overview",
      zh: "景点简介",
      kr: "장소 요약 안내"
    },
    itineraryGalleryTitle: {
      vi: "Hình ảnh thực tế",
      en: "Photo Gallery",
      zh: "实景图片",
      kr: "현장 사진"
    },
    itineraryViewDetails: {
      vi: "Xem ảnh & chi tiết",
      en: "Photos & Details",
      zh: "查看照片与详情",
      kr: "사진·상세 보기"
    },
    sosGuidedMapTitle: {
      vi: "BẢN ĐỒ HƯỚNG DẪN ĐẾN ĐIỂM HỖ TRỢ SOS",
      en: "GUIDED MAP TO SOS SAFE POINT",
      zh: "紧急援助指定地点地图导航",
      kr: "지정 SOS 안전 구역 길찾기 지도"
    },
    sosGuidedMapBadge: {
      vi: "ĐIỂM QUY ĐỊNH",
      en: "DESIGNATED POINT",
      zh: "指定地点",
      kr: "관리자 지정"
    },
    sosOpenDirectionsBtn: {
      vi: "Mở Bản Đồ Dẫn Đường Ngay",
      en: "Open Live Directions Now",
      zh: "立即打开地图导航",
      kr: "지금 바로 길찾기 열기"
    },
    sosRouteInstructionsLabel: {
      vi: "Hướng dẫn di chuyển",
      en: "Route Guidance",
      zh: "前往指引",
      kr: "이동 안내"
    },
    itineraryReturnPortBtn: {
      vi: "Đường về lại Cảng CRIP (tuyến chuẩn)",
      en: "Return to CRIP Port (Official Route)",
      zh: "按官方路线返回金兰国际港",
      kr: "공식 경로로 깜라인 국제항 복귀"
    },
    sosRouteOverviewBtn: {
      vi: "Xem tuyến đường chuẩn từ ngoài vào Cảng",
      en: "Open Official Port Access Route",
      zh: "打开官方进港标准路线",
      kr: "공식 항구 진입 경로 열기"
    },
    sosNavigateFromHereBtn: {
      vi: "Dẫn đường từ vị trí tôi về Cảng (qua tuyến chuẩn)",
      en: "Navigate from My Location (via Official Route)",
      zh: "从当前位置按官方路线导航回港",
      kr: "내 위치에서 공식 경로로 길찾기"
    },
    sosRouteWaypointsNote: {
      vi: "Tuyến chuẩn vào cảng: Điểm đầu tuyến (12.020253, 109.215189) ➔ Cảng CRIP (11.882204, 109.226772)",
      en: "Official Access Route: Entry Point (12.020253, 109.215189) ➔ CRIP Port (11.882204, 109.226772)",
      zh: "官方进港路线：入口点 (12.020253, 109.215189) ➔ 金兰国际港 (11.882204, 109.226772)",
      kr: "공식 진입 경로: 진입점 (12.020253, 109.215189) ➔ 깜라인 국제항 (11.882204, 109.226772)"
    },
    driverCardTitleLocalized: {
      vi: "LÀM ƠN ĐƯA TÔI VỀ CẢNG QUỐC TẾ CAM RANH",
      en: "PLEASE TAKE ME BACK TO CAM RANH INTERNATIONAL PORT",
      zh: "请带我返回金兰国际港",
      kr: "깜라인 국제항으로 데려다주세요"
    },
    driverCardAddressLocalized: {
      vi: "Cảng Quốc tế Cam Ranh, Bán đảo Cam Ranh, TP. Cam Ranh, Tỉnh Khánh Hòa",
      en: "Cam Ranh International Port, Cam Ranh Peninsula, Cam Ranh City, Khanh Hoa Province",
      zh: "越南庆和省金兰市金兰半岛金兰国际港",
      kr: "베트남 카인호아성 깜라인시 깜라인 반도 깜라인 국제항"
    },
    driverCardNoticeLocalized: {
      vi: "Tài xế taxi lưu ý: Đi theo tuyến đường chuẩn vào Bán đảo Cam Ranh (qua 12.020253, 109.215189) thẳng tới Cảng Quốc tế Cam Ranh.",
      en: "Driver note: Follow the official Cam Ranh Peninsula access road (via 12.020253, 109.215189) straight to Cam Ranh International Port.",
      zh: "司机提示：请沿金兰半岛官方进港道路（经 12.020253, 109.215189）直达金兰国际港。",
      kr: "기사님 안내: 깜라인 반도 공식 진입 도로(12.020253, 109.215189 경유)를 따라 깜라인 국제항으로 직진해 주세요."
    },
    driverCardVietnameseBoxLabel: {
      vi: "Thẻ địa chỉ đưa tài xế xem:",
      en: "Show this Vietnamese card to local taxi driver:",
      zh: "请向当地出租车司机出示以下越南语：",
      kr: "현지 택시 기사님께 보여줄 베트남어 안내:"
    },
    phraseVietnameseLabel: {
      vi: "Câu tiếng Việt:",
      en: "Vietnamese phrase to show / play:",
      zh: "向当地人出示 / 朗读的越南语：",
      kr: "현지인에게 보여주거나 들려줄 베트남어:"
    },
    shipsInPortLabel: {
      vi: "Tàu đang cập cảng",
      en: "Ships in Port",
      zh: "当前在港游轮",
      kr: "현재 입항 선박"
    },
    selectYourShipLabel: {
      vi: "Chọn tàu của bạn:",
      en: "Select your ship:",
      zh: "请选择您的游轮：",
      kr: "탑승 선박을 선택하세요:"
    },
    overnightBadge: {
      vi: "Cập cảng qua đêm",
      en: "Overnight Stay",
      zh: "过夜停靠",
      kr: "야간 정박"
    },
    overnightNightsUnit: {
      vi: "đêm",
      en: "night(s)",
      zh: "晚",
      kr: "박"
    },
    sameDayCallBadge: {
      vi: "Trong ngày",
      en: "Same-Day Call",
      zh: "当日停靠",
      kr: "당일 기항"
    },
    shipArrivalLabel: {
      vi: "Giờ cập",
      en: "Arrival",
      zh: "靠泊",
      kr: "입항"
    },
    shipDepartureLabel: {
      vi: "Giờ rời cảng",
      en: "Departure",
      zh: "离港",
      kr: "출항"
    },
    countdownDays: {
      vi: "Ngày",
      en: "Days",
      zh: "天",
      kr: "일"
    },
    overnightGangwayTitle: {
      vi: "Lưu ý tàu cập cảng qua đêm",
      en: "Overnight Stay Notice",
      zh: "过夜停靠须知",
      kr: "야간 정박 안내"
    },
    phraseStopButton: {
      vi: "Dừng phát",
      en: "Stop",
      zh: "停止",
      kr: "중지"
    },
    phraseFullscreenBtn: {
      vi: "Phóng to",
      en: "Full Screen",
      zh: "全屏展示",
      kr: "전체 화면"
    },
    phraseShowLocalHint: {
      vi: "Đưa màn hình này cho tài xế hoặc người bản địa xem",
      en: "Show this screen to the taxi driver or local staff",
      zh: "请将此屏幕出示给司机或当地工作人员",
      kr: "이 화면을 택시 기사님이나 현지인에게 보여주세요"
    },
    phraseAudioUnavailable: {
      vi: "Thiết bị chưa bật âm thanh hoặc thiếu giọng đọc tiếng Việt — hãy bấm \"Phóng to\" để đưa trực tiếp cho người bản địa xem.",
      en: "Audio playback is unavailable on this device — tap \"Full Screen\" to show the Vietnamese text directly.",
      zh: "当前设备暂不支持语音播放 — 请点击“全屏展示”直接向当地人出示。",
      kr: "이 기기에서 음성 재생이 지원되지 않습니다 — \"전체 화면\"을 눌러 현지인에게 직접 보여주세요."
    }
  }
};
