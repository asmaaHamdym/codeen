"""
Hand-written demo data for `seed_data` (ui/prompts/12-realistic-seed.md).

One entry = one @codeen.test user + her lifestyle answers + one ad. Every value is a stored
value from core/preferences.py. `photos` names a room set in ads/seed_photos/ (room ads),
`avatar` a file in ads/seed_photos/people/ (seekers). `available_in_days` is counted from the
seed date, so listings never look stale. Answers vary on purpose so match % spreads out.

Lifestyle keys: prayer, kitchen, cleanliness, sleep, guests, smoking, pets, noise.
"""

LISTINGS = [
    # ---------------- Hosts: room ads ----------------
    {
        "first_name": "Maryam", "last_name": "Siddiqui", "role": "host", "age": 31,
        "occupation": "professional", "languages": ["english", "urdu"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "strict_halal_no_alcohol", "cleanliness": "spotless",
                      "sleep": "early_bird", "guests": "rarely", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": ["smoking"],
        "ad": {
            "ad_type": "room_ad", "title": "Single room in a calm Walthamstow flat",
            "description": "Compact, bright single room in my two-bed flat, five minutes from Walthamstow Central. "
                           "I'm a pharmacist and mostly home in the evenings. The kitchen is strictly halal and we keep "
                           "the flat tidy and quiet after 10pm. Bills and broadband included.",
            "room_type": "single_room", "price": 780, "city": "London", "area": "E17 7JN",
            "amenities": ["furnished", "washing_machine", "fast_wifi", "near_station", "bills_included"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "very_tidy", "no_pets"],
            "house_rules": ["no_smoking", "no_alcohol", "quiet_after_10pm"],
            "available_in_days": 14, "photos": "home-01",
        },
    },
    {
        "first_name": "Hafsa", "last_name": "Rahman", "role": "host", "age": 28,
        "occupation": "professional", "languages": ["english", "bengali"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "fairly_tidy",
                      "sleep": "flexible", "guests": "occasionally", "smoking": "never", "pets": "fine_with_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Light room near Fallowfield, all bills in",
            "description": "Single room in a sunny flat I share with one other sister. Open-plan lounge and a big kitchen "
                           "we actually cook in together, usually on weekends. Ten minutes to the university on the bus, "
                           "and the masjid on Wilmslow Road is a short walk.",
            "room_type": "single_room", "price": 520, "city": "Manchester", "area": "M14 6HP",
            "amenities": ["furnished", "washing_machine", "fast_wifi", "near_mosque", "bills_included"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "fine_with_pets"],
            "house_rules": ["no_smoking", "shoes_off"],
            "available_in_days": 7, "photos": "home-02",
        },
    },
    {
        "first_name": "Sumayya", "last_name": "Patel", "role": "host", "age": 24,
        "occupation": "student", "languages": ["english", "gujarati"],
        "lifestyle": {"prayer": "sometimes", "kitchen": "halal_meat_only", "cleanliness": "fairly_tidy",
                      "sleep": "night_owl", "guests": "occasionally", "smoking": "never", "pets": "no_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Student room with desk, Hyde Park",
            "description": "Single room with a proper desk and a reading chair, in a four-bed student house off Hyde Park "
                           "Road. We're all PhD or master's students, so it's quiet in exam season and friendly the rest of "
                           "the time. Twelve minutes' walk to the university.",
            "room_type": "single_room", "price": 450, "city": "Leeds", "area": "LS6 1AS",
            "amenities": ["furnished", "bike_storage", "fast_wifi"],
            "habit_tags": ["non_smoker", "halal_kitchen"],
            "house_rules": ["no_smoking", "guests_with_notice"],
            "available_in_days": 21, "photos": "room-01",
        },
    },
    {
        "first_name": "Khadija", "last_name": "Yusuf", "role": "host", "age": 35,
        "occupation": "professional", "languages": ["english", "somali", "arabic"],
        "lifestyle": {"prayer": "daily_congregation", "kitchen": "strict_halal_no_alcohol", "cleanliness": "spotless",
                      "sleep": "early_bird", "guests": "rarely", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": ["kitchen"],
        "ad": {
            "ad_type": "room_ad", "title": "Bright double room by the mosque",
            "description": "Warm double room with built-in wardrobes in my terraced house in Sparkhill. The masjid is at "
                           "the end of the road and the Stratford Road shops are two minutes away. I'm a teacher, up early, "
                           "and looking for someone who keeps a halal home like I do.",
            "room_type": "double_room", "price": 575, "city": "Birmingham", "area": "B11 4BW",
            "amenities": ["furnished", "washing_machine", "garden", "near_mosque"],
            "habit_tags": ["prays_five_daily", "non_smoker", "early_sleeper", "halal_kitchen", "quran_dhikr_at_home", "no_drinker"],
            "house_rules": ["no_smoking", "no_alcohol", "shoes_off"],
            "available_in_days": 10, "photos": "room-02",
        },
    },
    {
        "first_name": "Ruqayya", "last_name": "Hussain", "role": "host", "age": 42,
        "occupation": "professional", "languages": ["english", "urdu", "punjabi"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "fairly_tidy",
                      "sleep": "early_bird", "guests": "occasionally", "smoking": "never", "pets": "fine_with_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Large double room in a family home",
            "description": "Big double room in a quiet family house near Great Horton. My two daughters are at university, "
                           "so it's just me most of the week. You'd have your own shelf in the kitchen and use of the "
                           "garden. Parking on the drive if you need it.",
            "room_type": "double_room", "price": 430, "city": "Bradford", "area": "BD7 3AA",
            "amenities": ["parking", "garden", "washing_machine", "furnished", "bills_included"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "fine_with_pets"],
            "house_rules": ["shoes_off", "guests_with_notice"],
            "available_in_days": 5, "photos": "room-03",
        },
    },
    {
        "first_name": "Amina", "last_name": "Mohamed", "role": "host", "age": 29,
        "occupation": "professional", "languages": ["english", "swahili"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "relaxed",
                      "sleep": "flexible", "guests": "often", "smoking": "never", "pets": "have_pets", "noise": "lively"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Double room with desk, Highfields",
            "description": "Double room with a desk by the window in my friendly, busy house. I have a cat called Biscuit "
                           "and friends over for iftar most weekends in Ramadan, so it suits someone sociable. "
                           "Close to the station and the Evington Road cafés.",
            "room_type": "double_room", "price": 495, "city": "Leicester", "area": "LE2 0QH",
            "amenities": ["furnished", "fast_wifi", "near_station"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "fine_with_pets"],
            "house_rules": ["no_smoking"],
            "available_in_days": 30, "photos": "room-04",
        },
    },
    {
        "first_name": "Zainab", "last_name": "Ali", "role": "host", "age": 26,
        "occupation": "professional", "languages": ["english", "arabic"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "strict_halal_no_alcohol", "cleanliness": "fairly_tidy",
                      "sleep": "flexible", "guests": "occasionally", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Quiet single room near Finsbury Park",
            "description": "Neat single room with a desk, in a two-bed flat a short walk from Finsbury Park station and "
                           "the mosque. I'm a junior doctor on shifts, so I value a calm, considerate home. "
                           "Ideal for a student or young professional.",
            "room_type": "single_room", "price": 760, "city": "London", "area": "N4 3HF",
            "amenities": ["furnished", "fast_wifi", "near_station", "near_mosque", "washing_machine", "bills_included"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "no_drinker"],
            "house_rules": ["no_smoking", "no_alcohol", "quiet_after_10pm"],
            "available_in_days": 18, "photos": "room-05",
        },
    },
    {
        "first_name": "Layla", "last_name": "Haddad", "role": "host", "age": 30,
        "occupation": "professional", "languages": ["english", "arabic", "french"],
        "lifestyle": {"prayer": "sometimes", "kitchen": "halal_meat_only", "cleanliness": "spotless",
                      "sleep": "night_owl", "guests": "occasionally", "smoking": "never", "pets": "no_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Ensuite room in a new-build, city centre",
            "description": "Modern ensuite double in a new-build flat near Piccadilly, with a gym and concierge in the "
                           "building. I work in design and often work late, so evenings are relaxed. Looking for a tidy "
                           "sister who wants her own bathroom.",
            "room_type": "ensuite_room", "price": 690, "city": "Manchester", "area": "M1 2WD",
            "amenities": ["ensuite", "furnished", "fast_wifi", "near_station", "bike_storage"],
            "habit_tags": ["non_smoker", "halal_kitchen", "very_tidy"],
            "house_rules": ["no_smoking", "shoes_off", "no_pets"],
            "available_in_days": 12, "photos": "room-06",
        },
    },
    {
        "first_name": "Nadia", "last_name": "Begum", "role": "host", "age": 33,
        "occupation": "professional", "languages": ["english", "bengali"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "strict_halal_no_alcohol", "cleanliness": "spotless",
                      "sleep": "early_bird", "guests": "rarely", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Ensuite double near East London Mosque",
            "description": "Stylish ensuite double room in my flat off Whitechapel Road, two minutes from the East London "
                           "Mosque and the Elizabeth line. I'm an accountant, early to bed and early to fajr. The kitchen "
                           "is strictly halal.",
            "room_type": "ensuite_room", "price": 920, "city": "London", "area": "E1 1JX",
            "amenities": ["ensuite", "furnished", "fast_wifi", "near_station", "near_mosque", "washing_machine", "bills_included"],
            "habit_tags": ["prays_five_daily", "non_smoker", "early_sleeper", "halal_kitchen", "very_tidy", "no_drinker"],
            "house_rules": ["no_smoking", "no_alcohol", "shoes_off", "quiet_after_10pm"],
            "available_in_days": 25, "photos": "room-07",
        },
    },
    {
        "first_name": "Safiya", "last_name": "Iqbal", "role": "host", "age": 37,
        "occupation": "professional", "languages": ["english", "urdu", "pashto"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "fairly_tidy",
                      "sleep": "early_bird", "guests": "occasionally", "smoking": "never", "pets": "no_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "room_ad", "title": "Cosy double room in Small Heath",
            "description": "Double room with plenty of storage in my three-bed house, close to Small Heath Park and the "
                           "Coventry Road shops. I'm a nurse on day shifts. You'd share with me and one other sister, "
                           "and we often eat together.",
            "room_type": "double_room", "price": 560, "city": "Birmingham", "area": "B10 0NP",
            "amenities": ["furnished", "washing_machine", "parking", "near_mosque"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "quran_dhikr_at_home"],
            "house_rules": ["shoes_off", "guests_with_notice"],
            "available_in_days": 3, "photos": "room-08",
        },
    },
    # ---------------- Seekers: looking for a room ----------------
    {
        "first_name": "Iman", "last_name": "Tahir", "role": "seeker", "age": 22,
        "occupation": "student", "languages": ["english", "urdu"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "fairly_tidy",
                      "sleep": "night_owl", "guests": "rarely", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Master's student looking for a quiet room",
            "description": "Starting my master's in pharmacology and looking for a quiet room near campus. I study late, "
                           "pray on time and keep to myself during the week. Happy to cook for the house on weekends.",
            "room_type": "single_room", "price": 480, "city": "Leeds", "preferred_areas": ["LS6", "LS2"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen"],
            "min_stay_months": 6, "max_stay_months": 12,
            "available_in_days": 20, "avatar": "person-01.jpg",
        },
    },
    {
        "first_name": "Asma", "last_name": "Karim", "role": "seeker", "age": 27,
        "occupation": "professional", "languages": ["english", "arabic"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "strict_halal_no_alcohol", "cleanliness": "spotless",
                      "sleep": "early_bird", "guests": "rarely", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": ["smoking"],
        "ad": {
            "ad_type": "looking_for_room", "title": "Teacher seeking a calm, halal home",
            "description": "Primary school teacher relocating to Birmingham for a new post. I'm up early, keep my space "
                           "spotless and would love a home where the Qur'an is played and fajr is prayed together.",
            "room_type": "double_room", "price": 580, "city": "Birmingham", "preferred_areas": ["B11", "B12", "B10"],
            "habit_tags": ["prays_five_daily", "non_smoker", "early_sleeper", "halal_kitchen", "quran_dhikr_at_home", "very_tidy"],
            "min_stay_months": 12,
            "available_in_days": 14, "avatar": "person-02.jpg",
        },
    },
    {
        "first_name": "Yusra", "last_name": "Chowdhury", "role": "seeker", "age": 29,
        "occupation": "professional", "languages": ["english", "bengali"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "fairly_tidy",
                      "sleep": "flexible", "guests": "occasionally", "smoking": "never", "pets": "fine_with_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Looking for a room in East London",
            "description": "I work in NHS admin and I'm moving out of my family home for the first time. I love reading, "
                           "a cup of chai and a tidy kitchen. Looking for a friendly sister to share with, ideally near "
                           "Walthamstow or Leyton.",
            "room_type": "single_room", "price": 800, "city": "London", "preferred_areas": ["E17", "E10", "E11"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "fine_with_pets"],
            "min_stay_months": 3, "max_stay_months": 12,
            "available_in_days": 30, "avatar": "person-03.jpg",
        },
    },
    {
        "first_name": "Hawa", "last_name": "Abdi", "role": "seeker", "age": 32,
        "occupation": "professional", "languages": ["english", "somali"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "spotless",
                      "sleep": "flexible", "guests": "rarely", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Nurse on shifts needs an ensuite",
            "description": "Staff nurse at the MRI working rotating shifts, so I'm looking for an ensuite where I won't "
                           "disturb anyone coming in late. Clean, quiet and easy to live with.",
            "room_type": "ensuite_room", "price": 650, "city": "Manchester", "preferred_areas": ["M14", "M13", "M1"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "very_tidy"],
            "min_stay_months": 6,
            "available_in_days": 10, "avatar": "person-04.jpg",
        },
    },
    {
        "first_name": "Rania", "last_name": "Saleh", "role": "seeker", "age": 20,
        "occupation": "student", "languages": ["english", "arabic"],
        "lifestyle": {"prayer": "sometimes", "kitchen": "halal_meat_only", "cleanliness": "relaxed",
                      "sleep": "night_owl", "guests": "often", "smoking": "never", "pets": "fine_with_pets", "noise": "lively"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Second-year student, sociable and easy-going",
            "description": "Law student at City looking for a room for second year. I'm sociable, love hosting a film "
                           "night and I'm still learning to cook. Hoping for a friendly sisters' house in north London.",
            "room_type": "single_room", "price": 750, "city": "London", "preferred_areas": ["N4", "N7", "N19"],
            "habit_tags": ["non_smoker", "halal_kitchen", "fine_with_pets"],
            "max_stay_months": 12,
            "available_in_days": 40, "avatar": "person-05.jpg",
        },
    },
    {
        "first_name": "Bushra", "last_name": "Akhtar", "role": "seeker", "age": 38,
        "occupation": "professional", "languages": ["english", "urdu", "punjabi"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "strict_halal_no_alcohol", "cleanliness": "fairly_tidy",
                      "sleep": "early_bird", "guests": "occasionally", "smoking": "never", "pets": "no_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Home cook looking for a family-style house",
            "description": "I run a small catering business from home kitchens and I'm looking for a room in a warm, "
                           "family-style house. You'd never go hungry! Prefer somewhere with parking and a garden.",
            "room_type": "double_room", "price": 450, "city": "Bradford", "preferred_areas": ["BD7", "BD8"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "no_drinker"],
            "min_stay_months": 12, "max_stay_months": 24,
            "available_in_days": 7, "avatar": "person-06.jpg",
        },
    },
    {
        "first_name": "Selin", "last_name": "Kaya", "role": "seeker", "age": 23,
        "occupation": "student", "languages": ["english", "turkish"],
        "lifestyle": {"prayer": "sometimes", "kitchen": "no_preference", "cleanliness": "fairly_tidy",
                      "sleep": "night_owl", "guests": "occasionally", "smoking": "never", "pets": "fine_with_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Architecture student, city-centre room please",
            "description": "Final-year architecture student, usually in the studio or a café with my sketchbook. "
                           "Looking for a room close to the city centre and good transport. Tidy, friendly, and I make "
                           "very good Turkish tea.",
            "room_type": "single_room", "price": 600, "city": "Manchester", "preferred_areas": ["M1", "M15", "M4"],
            "habit_tags": ["non_smoker", "fine_with_pets"],
            "min_stay_months": 6, "max_stay_months": 12,
            "available_in_days": 21, "avatar": "person-07.jpg",
        },
    },
    {
        "first_name": "Farah", "last_name": "Mirza", "role": "seeker", "age": 26,
        "occupation": "professional", "languages": ["english", "persian"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "halal_meat_only", "cleanliness": "fairly_tidy",
                      "sleep": "flexible", "guests": "occasionally", "smoking": "never", "pets": "have_pets", "noise": "moderate"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Librarian with a cat, seeking a pet-friendly home",
            "description": "I'm a librarian at the university and I come with a very well-behaved cat. Looking for a "
                           "pet-friendly double room, ideally near the station. Weekends are for long walks and books.",
            "room_type": "double_room", "price": 500, "city": "Leicester", "preferred_areas": ["LE2", "LE5"],
            "habit_tags": ["prays_five_daily", "non_smoker", "halal_kitchen", "fine_with_pets"],
            "available_in_days": 28, "avatar": "person-08.jpg",
        },
    },
    {
        "first_name": "Aaliyah", "last_name": "Noor", "role": "seeker", "age": 30,
        "occupation": "professional", "languages": ["english", "malay"],
        "lifestyle": {"prayer": "five_daily", "kitchen": "strict_halal_no_alcohol", "cleanliness": "spotless",
                      "sleep": "early_bird", "guests": "rarely", "smoking": "never", "pets": "no_pets", "noise": "quiet"},
        "dealbreakers": [],
        "ad": {
            "ad_type": "looking_for_room", "title": "Software engineer seeking ensuite in E1",
            "description": "Software engineer working hybrid, so I need a quiet spot for calls two days a week. Looking "
                           "for an ensuite near Whitechapel or Aldgate, in a strictly halal home with an early rhythm.",
            "room_type": "ensuite_room", "price": 950, "city": "London", "preferred_areas": ["E1", "E2"],
            "habit_tags": ["prays_five_daily", "non_smoker", "early_sleeper", "halal_kitchen", "very_tidy", "no_drinker"],
            "min_stay_months": 12,
            "available_in_days": 35, "avatar": "person-09.jpg",
        },
    },
]
