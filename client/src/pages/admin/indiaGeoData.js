/**
 * Comprehensive Indian Administrative Geographic Dataset & Boundaries
 * Covers all 28 States & 8 Union Territories with comprehensive District coverage
 * Powers the 3-Tier Hierarchical Spatial Intelligence (National -> State -> District)
 */

export const INDIA_NATIONAL_BOUNDS = {
  center: [22.0, 79.0],
  zoom: 4.2,
  minZoom: 3.5,
  maxZoom: 18,
  // Bounding box strictly encompassing the Republic of India (Kashmir to Kanyakumari, Gujarat to Arunachal)
  bounds: [
    [7.0, 68.0],  // South-West (Kanyakumari / Lakshadweep / Gujarat)
    [36.5, 97.5]  // North-East (Kashmir / Ladakh / Arunachal Pradesh)
  ],
  googleBounds: {
    north: 37.5,
    south: 6.5,
    west: 67.5,
    east: 98.0
  }
};

export const INDIAN_STATES = [
  {
    "id": "andaman-nicobar",
    "name": "Andaman and Nicobar Islands",
    "center": [
      11.7401,
      92.6586
    ],
    "zoom": 7,
    "bounds": [
      [
        6.5,
        92
      ],
      [
        14,
        94.5
      ]
    ],
    "districts": [
      {
        "id": "south-andaman",
        "name": "South Andaman (Port Blair)",
        "center": [
          11.6234,
          92.7265
        ],
        "zoom": 12,
        "keywords": [
          "port blair",
          "south andaman",
          "havelock",
          "cellular jail",
          "744101"
        ]
      },
      {
        "id": "north-middle-andaman",
        "name": "North and Middle Andaman (Mayabunder)",
        "center": [
          12.92,
          92.93
        ],
        "zoom": 11,
        "keywords": [
          "mayabunder",
          "diglipur",
          "rangat"
        ]
      },
      {
        "id": "nicobar",
        "name": "Nicobar (Car Nicobar)",
        "center": [
          9.15,
          92.82
        ],
        "zoom": 10,
        "keywords": [
          "car nicobar",
          "great nicobar",
          "campbell bay"
        ]
      }
    ]
  },
  {
    "id": "andhra-pradesh",
    "name": "Andhra Pradesh",
    "center": [
      15.9129,
      79.74
    ],
    "zoom": 7,
    "bounds": [
      [
        12.6,
        76.7
      ],
      [
        19.2,
        84.8
      ]
    ],
    "districts": [
      {
        "id": "visakhapatnam",
        "name": "Visakhapatnam",
        "center": [
          17.6868,
          83.2185
        ],
        "zoom": 12,
        "keywords": [
          "visakhapatnam",
          "vizag",
          "mvp colony",
          "gajuwaka",
          "530001"
        ]
      },
      {
        "id": "vijayawada",
        "name": "NTR (Vijayawada)",
        "center": [
          16.5062,
          80.648
        ],
        "zoom": 12,
        "keywords": [
          "vijayawada",
          "ntr",
          "benz circle",
          "520001"
        ]
      },
      {
        "id": "guntur",
        "name": "Guntur",
        "center": [
          16.3067,
          80.4365
        ],
        "zoom": 12,
        "keywords": [
          "guntur",
          "amaravati",
          "522001"
        ]
      },
      {
        "id": "tirupati",
        "name": "Tirupati",
        "center": [
          13.6288,
          79.4192
        ],
        "zoom": 12,
        "keywords": [
          "tirupati",
          "alipiri",
          "517501"
        ]
      },
      {
        "id": "kurnool",
        "name": "Kurnool",
        "center": [
          15.8281,
          78.0373
        ],
        "zoom": 12,
        "keywords": [
          "kurnool",
          "518001"
        ]
      },
      {
        "id": "nellore",
        "name": "Sri Potti Sriramulu Nellore",
        "center": [
          14.4426,
          79.9865
        ],
        "zoom": 12,
        "keywords": [
          "nellore",
          "524001"
        ]
      },
      {
        "id": "kakinada",
        "name": "Kakinada",
        "center": [
          16.9891,
          82.2475
        ],
        "zoom": 12,
        "keywords": [
          "kakinada",
          "533001"
        ]
      },
      {
        "id": "kadapa",
        "name": "YSR Kadapa",
        "center": [
          14.4673,
          78.8242
        ],
        "zoom": 12,
        "keywords": [
          "kadapa",
          "ysr",
          "516001"
        ]
      },
      {
        "id": "anantapur",
        "name": "Anantapur",
        "center": [
          14.6819,
          77.6006
        ],
        "zoom": 12,
        "keywords": [
          "anantapur",
          "515001"
        ]
      },
      {
        "id": "chittoor",
        "name": "Chittoor",
        "center": [
          13.2172,
          79.1003
        ],
        "zoom": 12,
        "keywords": [
          "chittoor",
          "517001"
        ]
      },
      {
        "id": "eluru",
        "name": "Eluru",
        "center": [
          16.7107,
          81.0952
        ],
        "zoom": 12,
        "keywords": [
          "eluru",
          "534001"
        ]
      },
      {
        "id": "ongole",
        "name": "Prakasam (Ongole)",
        "center": [
          15.5057,
          80.0499
        ],
        "zoom": 12,
        "keywords": [
          "ongole",
          "prakasam",
          "523001"
        ]
      },
      {
        "id": "srikakulam",
        "name": "Srikakulam",
        "center": [
          18.2969,
          83.8968
        ],
        "zoom": 12,
        "keywords": [
          "srikakulam",
          "532001"
        ]
      },
      {
        "id": "vizianagaram",
        "name": "Vizianagaram",
        "center": [
          18.1067,
          83.3956
        ],
        "zoom": 12,
        "keywords": [
          "vizianagaram",
          "535001"
        ]
      },
      {
        "id": "rajahmundry",
        "name": "East Godavari (Rajahmundry)",
        "center": [
          17.0005,
          81.804
        ],
        "zoom": 12,
        "keywords": [
          "rajahmundry",
          "rajamahendravaram",
          "533101"
        ]
      },
      {
        "id": "an無いya",
        "name": "Annamayya (Rayachoti)",
        "center": [
          14.056,
          78.752
        ],
        "zoom": 12,
        "keywords": [
          "rayachoti",
          "annamayya"
        ]
      },
      {
        "id": "bapatla",
        "name": "Bapatla",
        "center": [
          15.9042,
          80.4676
        ],
        "zoom": 12,
        "keywords": [
          "bapatla"
        ]
      },
      {
        "id": "palnadu",
        "name": "Palnadu (Narasaraopet)",
        "center": [
          16.2354,
          80.0496
        ],
        "zoom": 12,
        "keywords": [
          "palnadu",
          "narasaraopet"
        ]
      },
      {
        "id": "nandyal",
        "name": "Nandyal",
        "center": [
          15.4886,
          78.4836
        ],
        "zoom": 12,
        "keywords": [
          "nandyal"
        ]
      },
      {
        "id": "sri-sathya-sai",
        "name": "Sri Sathya Sai (Puttaparthi)",
        "center": [
          14.1654,
          77.8115
        ],
        "zoom": 12,
        "keywords": [
          "puttaparthi",
          "sathya sai"
        ]
      },
      {
        "id": "konaseema",
        "name": "Dr. B.R. Ambedkar Konaseema",
        "center": [
          16.57,
          81.99
        ],
        "zoom": 12,
        "keywords": [
          "konaseema",
          "amalapuram"
        ]
      },
      {
        "id": "anakapalli",
        "name": "Anakapalli",
        "center": [
          17.6913,
          83.0039
        ],
        "zoom": 12,
        "keywords": [
          "anakapalli"
        ]
      },
      {
        "id": "alluri",
        "name": "Alluri Sitharama Raju (Paderu)",
        "center": [
          18.0833,
          82.6667
        ],
        "zoom": 12,
        "keywords": [
          "paderu",
          "alluri"
        ]
      },
      {
        "id": "parvathipuram",
        "name": "Parvathipuram Manyam",
        "center": [
          18.77,
          83.42
        ],
        "zoom": 12,
        "keywords": [
          "parvathipuram"
        ]
      }
    ]
  },
  {
    "id": "arunachal-pradesh",
    "name": "Arunachal Pradesh",
    "center": [
      28.218,
      94.7278
    ],
    "zoom": 7,
    "bounds": [
      [
        26.6,
        91.5
      ],
      [
        29.5,
        97.4
      ]
    ],
    "districts": [
      {
        "id": "itanagar",
        "name": "Papum Pare (Itanagar)",
        "center": [
          27.0844,
          93.6053
        ],
        "zoom": 12,
        "keywords": [
          "itanagar",
          "naharlagun",
          "papum pare",
          "791111"
        ]
      },
      {
        "id": "tawang",
        "name": "Tawang",
        "center": [
          27.5861,
          91.8656
        ],
        "zoom": 12,
        "keywords": [
          "tawang",
          "790104"
        ]
      },
      {
        "id": "pasighat",
        "name": "East Siang (Pasighat)",
        "center": [
          28.0664,
          95.3265
        ],
        "zoom": 12,
        "keywords": [
          "pasighat",
          "siang"
        ]
      },
      {
        "id": "ziro",
        "name": "Lower Subansiri (Ziro)",
        "center": [
          27.5444,
          93.8197
        ],
        "zoom": 12,
        "keywords": [
          "ziro",
          "subansiri"
        ]
      },
      {
        "id": "changlang",
        "name": "Changlang",
        "center": [
          27.126,
          95.733
        ],
        "zoom": 12,
        "keywords": [
          "changlang"
        ]
      },
      {
        "id": "west-kameng",
        "name": "West Kameng (Bomdila)",
        "center": [
          27.2645,
          92.4227
        ],
        "zoom": 12,
        "keywords": [
          "bomdila",
          "kameng"
        ]
      }
    ]
  },
  {
    "id": "assam",
    "name": "Assam",
    "center": [
      26.2006,
      92.9376
    ],
    "zoom": 7.5,
    "bounds": [
      [
        24.1,
        89.7
      ],
      [
        28,
        96
      ]
    ],
    "districts": [
      {
        "id": "kamrup-metro",
        "name": "Kamrup Metropolitan (Guwahati)",
        "center": [
          26.1445,
          91.7362
        ],
        "zoom": 12,
        "keywords": [
          "guwahati",
          "dispur",
          "kamrup",
          "paltan bazar",
          "781001"
        ]
      },
      {
        "id": "dibrugarh",
        "name": "Dibrugarh",
        "center": [
          27.4728,
          94.912
        ],
        "zoom": 12,
        "keywords": [
          "dibrugarh",
          "786001"
        ]
      },
      {
        "id": "silchar",
        "name": "Cachar (Silchar)",
        "center": [
          24.8333,
          92.7789
        ],
        "zoom": 12,
        "keywords": [
          "silchar",
          "cachar",
          "788001"
        ]
      },
      {
        "id": "jorhat",
        "name": "Jorhat",
        "center": [
          26.7509,
          94.2037
        ],
        "zoom": 12,
        "keywords": [
          "jorhat",
          "785001"
        ]
      },
      {
        "id": "nagaon",
        "name": "Nagaon",
        "center": [
          26.3468,
          92.684
        ],
        "zoom": 12,
        "keywords": [
          "nagaon",
          "nowgong",
          "782001"
        ]
      },
      {
        "id": "tezpur",
        "name": "Sonitpur (Tezpur)",
        "center": [
          26.6338,
          92.7926
        ],
        "zoom": 12,
        "keywords": [
          "tezpur",
          "sonitpur"
        ]
      },
      {
        "id": "tinsukia",
        "name": "Tinsukia",
        "center": [
          27.4922,
          95.3468
        ],
        "zoom": 12,
        "keywords": [
          "tinsukia"
        ]
      },
      {
        "id": "barpeta",
        "name": "Barpeta",
        "center": [
          26.3211,
          91.0048
        ],
        "zoom": 12,
        "keywords": [
          "barpeta"
        ]
      }
    ]
  },
  {
    "id": "bihar",
    "name": "Bihar",
    "center": [
      25.0961,
      85.3131
    ],
    "zoom": 7.5,
    "bounds": [
      [
        24.2,
        83.3
      ],
      [
        27.5,
        88.3
      ]
    ],
    "districts": [
      {
        "id": "patna",
        "name": "Patna",
        "center": [
          25.5941,
          85.1376
        ],
        "zoom": 12,
        "keywords": [
          "patna",
          "danapur",
          "kankarbagh",
          "patliputra",
          "800001"
        ]
      },
      {
        "id": "gaya",
        "name": "Gaya",
        "center": [
          24.7955,
          85.0002
        ],
        "zoom": 12,
        "keywords": [
          "gaya",
          "bodh gaya",
          "823001"
        ]
      },
      {
        "id": "muzaffarpur",
        "name": "Muzaffarpur",
        "center": [
          26.1209,
          85.3647
        ],
        "zoom": 12,
        "keywords": [
          "muzaffarpur",
          "842001"
        ]
      },
      {
        "id": "bhagalpur",
        "name": "Bhagalpur",
        "center": [
          25.2425,
          86.9842
        ],
        "zoom": 12,
        "keywords": [
          "bhagalpur",
          "812001"
        ]
      },
      {
        "id": "darbhanga",
        "name": "Darbhanga",
        "center": [
          26.1542,
          85.8918
        ],
        "zoom": 12,
        "keywords": [
          "darbhanga",
          "846001"
        ]
      },
      {
        "id": "purnia",
        "name": "Purnia",
        "center": [
          25.7771,
          87.4753
        ],
        "zoom": 12,
        "keywords": [
          "purnia",
          "854301"
        ]
      },
      {
        "id": "begusarai",
        "name": "Begusarai",
        "center": [
          25.4182,
          86.1272
        ],
        "zoom": 12,
        "keywords": [
          "begusarai"
        ]
      },
      {
        "id": "rohtas",
        "name": "Rohtas (Sasaram)",
        "center": [
          24.95,
          84.03
        ],
        "zoom": 12,
        "keywords": [
          "sasaram",
          "rohtas"
        ]
      },
      {
        "id": "nalanda",
        "name": "Nalanda (Bihar Sharif)",
        "center": [
          25.2,
          85.52
        ],
        "zoom": 12,
        "keywords": [
          "nalanda",
          "bihar sharif",
          "rajgir"
        ]
      },
      {
        "id": "chhapra",
        "name": "Saran (Chhapra)",
        "center": [
          25.78,
          84.75
        ],
        "zoom": 12,
        "keywords": [
          "chhapra",
          "saran"
        ]
      }
    ]
  },
  {
    "id": "chandigarh",
    "name": "Chandigarh",
    "center": [
      30.7333,
      76.7794
    ],
    "zoom": 12.5,
    "bounds": [
      [
        30.65,
        76.68
      ],
      [
        30.82,
        76.88
      ]
    ],
    "districts": [
      {
        "id": "chandigarh-city",
        "name": "Chandigarh Central",
        "center": [
          30.7333,
          76.7794
        ],
        "zoom": 13,
        "keywords": [
          "chandigarh",
          "sector 17",
          "sector 35",
          "sector 22",
          "sukhna lake",
          "rock garden",
          "160017"
        ]
      },
      {
        "id": "chandigarh-south",
        "name": "Chandigarh South (Sectors 31-47)",
        "center": [
          30.705,
          76.76
        ],
        "zoom": 13,
        "keywords": [
          "sector 35",
          "sector 43",
          "sector 34",
          "sector 44",
          "160047"
        ]
      },
      {
        "id": "chandigarh-east",
        "name": "Chandigarh East (Manimajra / IT Park)",
        "center": [
          30.725,
          76.825
        ],
        "zoom": 13,
        "keywords": [
          "manimajra",
          "it park",
          "kishangarh",
          "160101"
        ]
      }
    ]
  },
  {
    "id": "chhattisgarh",
    "name": "Chhattisgarh",
    "center": [
      21.2787,
      81.8661
    ],
    "zoom": 7,
    "bounds": [
      [
        17.8,
        80.2
      ],
      [
        24.1,
        84.4
      ]
    ],
    "districts": [
      {
        "id": "raipur",
        "name": "Raipur",
        "center": [
          21.2514,
          81.6296
        ],
        "zoom": 12,
        "keywords": [
          "raipur",
          "atal nagar",
          "nava raipur",
          "492001"
        ]
      },
      {
        "id": "bilaspur",
        "name": "Bilaspur",
        "center": [
          22.0797,
          82.1409
        ],
        "zoom": 12,
        "keywords": [
          "bilaspur",
          "495001"
        ]
      },
      {
        "id": "durg",
        "name": "Durg (Bhilai)",
        "center": [
          21.1904,
          81.2849
        ],
        "zoom": 12,
        "keywords": [
          "durg",
          "bhilai",
          "490001"
        ]
      },
      {
        "id": "korba",
        "name": "Korba",
        "center": [
          22.3595,
          82.7501
        ],
        "zoom": 12,
        "keywords": [
          "korba",
          "495677"
        ]
      },
      {
        "id": "bastar",
        "name": "Bastar (Jagdalpur)",
        "center": [
          19.074,
          82.008
        ],
        "zoom": 12,
        "keywords": [
          "jagdalpur",
          "bastar"
        ]
      },
      {
        "id": "rajnandgaon",
        "name": "Rajnandgaon",
        "center": [
          21.097,
          81.034
        ],
        "zoom": 12,
        "keywords": [
          "rajnandgaon"
        ]
      }
    ]
  },
  {
    "id": "dadra-nagar-haveli-daman-diu",
    "name": "Dadra & Nagar Haveli and Daman & Diu",
    "center": [
      20.4283,
      72.8397
    ],
    "zoom": 9.5,
    "bounds": [
      [
        20,
        70.8
      ],
      [
        20.9,
        73.3
      ]
    ],
    "districts": [
      {
        "id": "daman",
        "name": "Daman",
        "center": [
          20.4283,
          72.8397
        ],
        "zoom": 13,
        "keywords": [
          "daman",
          "moti daman",
          "nani daman",
          "396210"
        ]
      },
      {
        "id": "diu",
        "name": "Diu",
        "center": [
          20.7144,
          70.9874
        ],
        "zoom": 13,
        "keywords": [
          "diu",
          "ghoghla",
          "362520"
        ]
      },
      {
        "id": "silvassa",
        "name": "Dadra and Nagar Haveli (Silvassa)",
        "center": [
          20.2763,
          73.0083
        ],
        "zoom": 12,
        "keywords": [
          "silvassa",
          "dadra",
          "nagar haveli",
          "396230"
        ]
      }
    ]
  },
  {
    "id": "goa",
    "name": "Goa",
    "center": [
      15.2993,
      74.124
    ],
    "zoom": 10,
    "bounds": [
      [
        14.9,
        73.6
      ],
      [
        15.8,
        74.4
      ]
    ],
    "districts": [
      {
        "id": "north-goa",
        "name": "North Goa (Panaji)",
        "center": [
          15.4909,
          73.8278
        ],
        "zoom": 12,
        "keywords": [
          "panaji",
          "panjim",
          "mapusa",
          "calangute",
          "candolim",
          "porvorim",
          "403001"
        ]
      },
      {
        "id": "south-goa",
        "name": "South Goa (Margao)",
        "center": [
          15.2832,
          73.9862
        ],
        "zoom": 12,
        "keywords": [
          "margao",
          "madgaon",
          "vasco",
          "colva",
          "403601"
        ]
      }
    ]
  },
  {
    "id": "gujarat",
    "name": "Gujarat",
    "center": [
      22.2587,
      71.1924
    ],
    "zoom": 7,
    "bounds": [
      [
        20.1,
        68.1
      ],
      [
        24.7,
        74.5
      ]
    ],
    "districts": [
      {
        "id": "ahmedabad",
        "name": "Ahmedabad",
        "center": [
          23.0225,
          72.5714
        ],
        "zoom": 12,
        "keywords": [
          "ahmedabad",
          "navrangpura",
          "sg highway",
          "maninagar",
          "bopal",
          "380001"
        ]
      },
      {
        "id": "surat",
        "name": "Surat",
        "center": [
          21.1702,
          72.8311
        ],
        "zoom": 12,
        "keywords": [
          "surat",
          "adajan",
          "varachha",
          "vesu",
          "395001"
        ]
      },
      {
        "id": "vadodara",
        "name": "Vadodara",
        "center": [
          22.3072,
          73.1812
        ],
        "zoom": 12,
        "keywords": [
          "vadodara",
          "baroda",
          "alkapuri",
          "sayajigunj",
          "390001"
        ]
      },
      {
        "id": "rajkot",
        "name": "Rajkot",
        "center": [
          22.3039,
          70.8022
        ],
        "zoom": 12,
        "keywords": [
          "rajkot",
          "kalawad",
          "360001"
        ]
      },
      {
        "id": "gandhinagar",
        "name": "Gandhinagar",
        "center": [
          23.2156,
          72.6369
        ],
        "zoom": 12,
        "keywords": [
          "gandhinagar",
          "infocity",
          "gift city",
          "382010"
        ]
      },
      {
        "id": "bhavnagar",
        "name": "Bhavnagar",
        "center": [
          21.7645,
          72.1519
        ],
        "zoom": 12,
        "keywords": [
          "bhavnagar",
          "364001"
        ]
      },
      {
        "id": "jamnagar",
        "name": "Jamnagar",
        "center": [
          22.4707,
          70.0577
        ],
        "zoom": 12,
        "keywords": [
          "jamnagar"
        ]
      },
      {
        "id": "junagadh",
        "name": "Junagadh",
        "center": [
          21.5222,
          70.4579
        ],
        "zoom": 12,
        "keywords": [
          "junagadh"
        ]
      },
      {
        "id": "kutch",
        "name": "Kutch (Bhuj)",
        "center": [
          23.242,
          69.6669
        ],
        "zoom": 11,
        "keywords": [
          "bhuj",
          "kutch",
          "gandhidham"
        ]
      }
    ]
  },
  {
    "id": "haryana",
    "name": "Haryana",
    "center": [
      29.0588,
      76.0856
    ],
    "zoom": 7.8,
    "bounds": [
      [
        27.6,
        74.4
      ],
      [
        30.9,
        77.6
      ]
    ],
    "districts": [
      {
        "id": "gurugram",
        "name": "Gurugram",
        "center": [
          28.4595,
          77.0266
        ],
        "zoom": 12,
        "keywords": [
          "gurugram",
          "gurgaon",
          "cyber hub",
          "sohna",
          "dlf",
          "122001"
        ]
      },
      {
        "id": "faridabad",
        "name": "Faridabad",
        "center": [
          28.4089,
          77.3178
        ],
        "zoom": 12,
        "keywords": [
          "faridabad",
          "ballabhgarh",
          "121001"
        ]
      },
      {
        "id": "panchkula",
        "name": "Panchkula",
        "center": [
          30.6942,
          76.8606
        ],
        "zoom": 12,
        "keywords": [
          "panchkula",
          "pinjore",
          "134109"
        ]
      },
      {
        "id": "ambala",
        "name": "Ambala",
        "center": [
          30.3782,
          76.7767
        ],
        "zoom": 12,
        "keywords": [
          "ambala",
          "cantt",
          "133001"
        ]
      },
      {
        "id": "karnal",
        "name": "Karnal",
        "center": [
          29.6857,
          76.9905
        ],
        "zoom": 12,
        "keywords": [
          "karnal",
          "132001"
        ]
      },
      {
        "id": "panipat",
        "name": "Panipat",
        "center": [
          29.3909,
          76.9635
        ],
        "zoom": 12,
        "keywords": [
          "panipat",
          "132103"
        ]
      },
      {
        "id": "rohtak",
        "name": "Rohtak",
        "center": [
          28.8955,
          76.6066
        ],
        "zoom": 12,
        "keywords": [
          "rohtak",
          "124001"
        ]
      },
      {
        "id": "hisar",
        "name": "Hisar",
        "center": [
          29.1492,
          75.7217
        ],
        "zoom": 12,
        "keywords": [
          "hisar",
          "125001"
        ]
      },
      {
        "id": "sonipat",
        "name": "Sonipat",
        "center": [
          28.9931,
          77.0151
        ],
        "zoom": 12,
        "keywords": [
          "sonipat",
          "kundli",
          "131001"
        ]
      },
      {
        "id": "kurukshetra",
        "name": "Kurukshetra",
        "center": [
          29.9695,
          76.8783
        ],
        "zoom": 12,
        "keywords": [
          "kurukshetra",
          "thanesar"
        ]
      }
    ]
  },
  {
    "id": "himachal-pradesh",
    "name": "Himachal Pradesh",
    "center": [
      31.1048,
      77.1734
    ],
    "zoom": 7.8,
    "bounds": [
      [
        30.3,
        75.7
      ],
      [
        33.3,
        79
      ]
    ],
    "districts": [
      {
        "id": "shimla",
        "name": "Shimla",
        "center": [
          31.1048,
          77.1734
        ],
        "zoom": 12,
        "keywords": [
          "shimla",
          "mall road",
          "chotta shimla",
          "171001"
        ]
      },
      {
        "id": "kangra",
        "name": "Kangra (Dharamshala)",
        "center": [
          32.0998,
          76.2691
        ],
        "zoom": 12,
        "keywords": [
          "dharamshala",
          "kangra",
          "mcleodganj",
          "176215"
        ]
      },
      {
        "id": "kullu",
        "name": "Kullu (Manali)",
        "center": [
          31.9579,
          77.1095
        ],
        "zoom": 12,
        "keywords": [
          "kullu",
          "manali",
          "175101"
        ]
      },
      {
        "id": "mandi",
        "name": "Mandi",
        "center": [
          31.7087,
          76.932
        ],
        "zoom": 12,
        "keywords": [
          "mandi",
          "iit mandi",
          "175001"
        ]
      },
      {
        "id": "solan",
        "name": "Solan (Baddi)",
        "center": [
          30.9045,
          77.0967
        ],
        "zoom": 12,
        "keywords": [
          "solan",
          "baddi",
          "kasauli",
          "173212"
        ]
      },
      {
        "id": "una",
        "name": "Una",
        "center": [
          31.4685,
          76.2708
        ],
        "zoom": 12,
        "keywords": [
          "una"
        ]
      },
      {
        "id": "chamba",
        "name": "Chamba",
        "center": [
          32.5534,
          76.1258
        ],
        "zoom": 12,
        "keywords": [
          "chamba",
          "dalhousie"
        ]
      },
      {
        "id": "bilaspur-hp",
        "name": "Bilaspur (HP)",
        "center": [
          31.34,
          76.76
        ],
        "zoom": 12,
        "keywords": [
          "bilaspur hp"
        ]
      }
    ]
  },
  {
    "id": "jammu-kashmir",
    "name": "Jammu and Kashmir",
    "center": [
      33.7782,
      76.5762
    ],
    "zoom": 7.5,
    "bounds": [
      [
        32.2,
        73.7
      ],
      [
        35.5,
        77.8
      ]
    ],
    "districts": [
      {
        "id": "srinagar",
        "name": "Srinagar",
        "center": [
          34.0837,
          74.7973
        ],
        "zoom": 12,
        "keywords": [
          "srinagar",
          "dal lake",
          "lal chowk",
          "rajbagh",
          "hazratbal",
          "190001"
        ]
      },
      {
        "id": "jammu",
        "name": "Jammu",
        "center": [
          32.7266,
          74.857
        ],
        "zoom": 12,
        "keywords": [
          "jammu",
          "gandhi nagar jammu",
          "trikuta nagar",
          "bahu plaza",
          "180001"
        ]
      },
      {
        "id": "anantnag",
        "name": "Anantnag (Islamabad)",
        "center": [
          33.7311,
          75.1522
        ],
        "zoom": 12,
        "keywords": [
          "anantnag",
          "pahalgam",
          "192101"
        ]
      },
      {
        "id": "baramulla",
        "name": "Baramulla",
        "center": [
          34.198,
          74.3636
        ],
        "zoom": 12,
        "keywords": [
          "baramulla",
          "gulmarg",
          "sopore",
          "193101"
        ]
      },
      {
        "id": "udhampur",
        "name": "Udhampur",
        "center": [
          32.9248,
          75.1378
        ],
        "zoom": 12,
        "keywords": [
          "udhampur",
          "182101"
        ]
      },
      {
        "id": "reasi",
        "name": "Reasi (Katra / Vaishno Devi)",
        "center": [
          32.99,
          74.83
        ],
        "zoom": 12,
        "keywords": [
          "katra",
          "reasi",
          "vaishno devi",
          "182301"
        ]
      },
      {
        "id": "pulwama",
        "name": "Pulwama",
        "center": [
          33.8719,
          74.8988
        ],
        "zoom": 12,
        "keywords": [
          "pulwama"
        ]
      },
      {
        "id": "kathua",
        "name": "Kathua",
        "center": [
          32.37,
          75.52
        ],
        "zoom": 12,
        "keywords": [
          "kathua"
        ]
      },
      {
        "id": "kupwara",
        "name": "Kupwara",
        "center": [
          34.5262,
          74.2546
        ],
        "zoom": 12,
        "keywords": [
          "kupwara"
        ]
      }
    ]
  },
  {
    "id": "jharkhand",
    "name": "Jharkhand",
    "center": [
      23.6102,
      85.2799
    ],
    "zoom": 7.5,
    "bounds": [
      [
        21.9,
        83.3
      ],
      [
        25.4,
        87.9
      ]
    ],
    "districts": [
      {
        "id": "ranchi",
        "name": "Ranchi",
        "center": [
          23.3441,
          85.3096
        ],
        "zoom": 12,
        "keywords": [
          "ranchi",
          "doranda",
          "morabadi",
          "hatia",
          "834001"
        ]
      },
      {
        "id": "jamshedpur",
        "name": "East Singhbhum (Jamshedpur)",
        "center": [
          22.8046,
          86.2029
        ],
        "zoom": 12,
        "keywords": [
          "jamshedpur",
          "tatanagar",
          "bistupur",
          "sakchi",
          "831001"
        ]
      },
      {
        "id": "dhanbad",
        "name": "Dhanbad",
        "center": [
          23.7957,
          86.4304
        ],
        "zoom": 12,
        "keywords": [
          "dhanbad",
          "iit ism",
          "826001"
        ]
      },
      {
        "id": "bokaro",
        "name": "Bokaro",
        "center": [
          23.6693,
          86.1511
        ],
        "zoom": 12,
        "keywords": [
          "bokaro",
          "steel city",
          "827001"
        ]
      },
      {
        "id": "deoghar",
        "name": "Deoghar",
        "center": [
          24.4826,
          86.7001
        ],
        "zoom": 12,
        "keywords": [
          "deoghar",
          "baidyanath"
        ]
      },
      {
        "id": "hazaribagh",
        "name": "Hazaribagh",
        "center": [
          23.996,
          85.3687
        ],
        "zoom": 12,
        "keywords": [
          "hazaribagh"
        ]
      }
    ]
  },
  {
    "id": "karnataka",
    "name": "Karnataka",
    "center": [
      15.3173,
      75.7139
    ],
    "zoom": 7,
    "bounds": [
      [
        11.5,
        74
      ],
      [
        18.5,
        78.6
      ]
    ],
    "districts": [
      {
        "id": "bengaluru-urban",
        "name": "Bengaluru Urban",
        "center": [
          12.9716,
          77.5946
        ],
        "zoom": 12,
        "keywords": [
          "bengaluru",
          "bangalore",
          "indiranagar",
          "koramangala",
          "whitefield",
          "jayanagar",
          "hsr layout",
          "electronic city",
          "560001"
        ]
      },
      {
        "id": "bengaluru-rural",
        "name": "Bengaluru Rural",
        "center": [
          13.22,
          77.57
        ],
        "zoom": 11,
        "keywords": [
          "devanahalli",
          "nelamangala",
          "doddaballapur"
        ]
      },
      {
        "id": "mysuru",
        "name": "Mysuru",
        "center": [
          12.2958,
          76.6394
        ],
        "zoom": 12,
        "keywords": [
          "mysuru",
          "mysore",
          "chamrajpet",
          "kuvempunagar",
          "570001"
        ]
      },
      {
        "id": "mangaluru",
        "name": "Dakshina Kannada (Mangaluru)",
        "center": [
          12.9141,
          74.856
        ],
        "zoom": 12,
        "keywords": [
          "mangaluru",
          "mangalore",
          "575001"
        ]
      },
      {
        "id": "hubballi-dharwad",
        "name": "Dharwad (Hubballi)",
        "center": [
          15.3647,
          75.124
        ],
        "zoom": 12,
        "keywords": [
          "hubballi",
          "hubli",
          "dharwad",
          "580020"
        ]
      },
      {
        "id": "belagavi",
        "name": "Belagavi",
        "center": [
          15.8497,
          74.4977
        ],
        "zoom": 12,
        "keywords": [
          "belagavi",
          "belgaum",
          "590001"
        ]
      },
      {
        "id": "kalaburagi",
        "name": "Kalaburagi (Gulbarga)",
        "center": [
          17.3297,
          76.8343
        ],
        "zoom": 12,
        "keywords": [
          "kalaburagi",
          "gulbarga",
          "585101"
        ]
      },
      {
        "id": "shivamogga",
        "name": "Shivamogga (Shimoga)",
        "center": [
          13.9299,
          75.5681
        ],
        "zoom": 12,
        "keywords": [
          "shivamogga",
          "shimoga"
        ]
      },
      {
        "id": "tumakuru",
        "name": "Tumakuru",
        "center": [
          13.3379,
          77.101
        ],
        "zoom": 12,
        "keywords": [
          "tumakuru",
          "tumkur"
        ]
      },
      {
        "id": "udupi",
        "name": "Udupi (Manipal)",
        "center": [
          13.3409,
          74.7421
        ],
        "zoom": 12,
        "keywords": [
          "udupi",
          "manipal"
        ]
      },
      {
        "id": "ballari",
        "name": "Ballari (Bellary)",
        "center": [
          15.1394,
          76.9214
        ],
        "zoom": 12,
        "keywords": [
          "ballari",
          "bellary"
        ]
      },
      {
        "id": "davanagere",
        "name": "Davanagere",
        "center": [
          14.4644,
          75.9218
        ],
        "zoom": 12,
        "keywords": [
          "davanagere"
        ]
      }
    ]
  },
  {
    "id": "kerala",
    "name": "Kerala",
    "center": [
      10.8505,
      76.2711
    ],
    "zoom": 7.5,
    "bounds": [
      [
        8.2,
        74.8
      ],
      [
        12.8,
        77.4
      ]
    ],
    "districts": [
      {
        "id": "thiruvananthapuram",
        "name": "Thiruvananthapuram",
        "center": [
          8.5241,
          76.9366
        ],
        "zoom": 12,
        "keywords": [
          "trivandrum",
          "thiruvananthapuram",
          "technopark",
          "kazhakkoottam",
          "pattom",
          "695001"
        ]
      },
      {
        "id": "ernakulam",
        "name": "Ernakulam (Kochi)",
        "center": [
          9.9816,
          76.2999
        ],
        "zoom": 12,
        "keywords": [
          "kochi",
          "cochin",
          "ernakulam",
          "kakkanad",
          "edappally",
          "682001"
        ]
      },
      {
        "id": "kozhikode",
        "name": "Kozhikode (Calicut)",
        "center": [
          11.2588,
          75.7804
        ],
        "zoom": 12,
        "keywords": [
          "kozhikode",
          "calicut",
          "mavoor",
          "673001"
        ]
      },
      {
        "id": "thrissur",
        "name": "Thrissur",
        "center": [
          10.5276,
          76.2144
        ],
        "zoom": 12,
        "keywords": [
          "thrissur",
          "trichur",
          "swaraj round",
          "680001"
        ]
      },
      {
        "id": "kollam",
        "name": "Kollam",
        "center": [
          8.8932,
          76.6141
        ],
        "zoom": 12,
        "keywords": [
          "kollam",
          "quilon",
          "691001"
        ]
      },
      {
        "id": "kannur",
        "name": "Kannur",
        "center": [
          11.8745,
          75.3704
        ],
        "zoom": 12,
        "keywords": [
          "kannur",
          "cannore",
          "670001"
        ]
      },
      {
        "id": "kottayam",
        "name": "Kottayam",
        "center": [
          9.5916,
          76.5222
        ],
        "zoom": 12,
        "keywords": [
          "kottayam"
        ]
      },
      {
        "id": "alappuzha",
        "name": "Alappuzha (Alleppey)",
        "center": [
          9.4981,
          76.3388
        ],
        "zoom": 12,
        "keywords": [
          "alappuzha",
          "alleppey"
        ]
      },
      {
        "id": "palakkad",
        "name": "Palakkad",
        "center": [
          10.7867,
          76.6548
        ],
        "zoom": 12,
        "keywords": [
          "palakkad",
          "palghat"
        ]
      },
      {
        "id": "malappuram",
        "name": "Malappuram",
        "center": [
          11.0732,
          76.074
        ],
        "zoom": 12,
        "keywords": [
          "malappuram"
        ]
      },
      {
        "id": "idukki",
        "name": "Idukki (Munnar)",
        "center": [
          9.85,
          76.97
        ],
        "zoom": 11,
        "keywords": [
          "idukki",
          "munnar"
        ]
      },
      {
        "id": "wayanad",
        "name": "Wayanad (Kalpetta)",
        "center": [
          11.605,
          76.083
        ],
        "zoom": 11,
        "keywords": [
          "wayanad",
          "kalpetta"
        ]
      },
      {
        "id": "kasaragod",
        "name": "Kasaragod",
        "center": [
          12.5,
          74.99
        ],
        "zoom": 12,
        "keywords": [
          "kasaragod"
        ]
      },
      {
        "id": "pathanamthitta",
        "name": "Pathanamthitta",
        "center": [
          9.2648,
          76.787
        ],
        "zoom": 12,
        "keywords": [
          "pathanamthitta",
          "sabarimala"
        ]
      }
    ]
  },
  {
    "id": "ladakh",
    "name": "Ladakh",
    "center": [
      34.1526,
      77.5771
    ],
    "zoom": 7,
    "bounds": [
      [
        32.2,
        75.5
      ],
      [
        36,
        80
      ]
    ],
    "districts": [
      {
        "id": "leh",
        "name": "Leh",
        "center": [
          34.1526,
          77.5771
        ],
        "zoom": 12,
        "keywords": [
          "leh",
          "pangong",
          "nubra",
          "khardung la",
          "shanti stupa",
          "194101"
        ]
      },
      {
        "id": "kargil",
        "name": "Kargil",
        "center": [
          34.5539,
          76.1349
        ],
        "zoom": 12,
        "keywords": [
          "kargil",
          "drass",
          "zanskar",
          "suru valley",
          "194103"
        ]
      }
    ]
  },
  {
    "id": "lakshadweep",
    "name": "Lakshadweep",
    "center": [
      10.5667,
      72.6417
    ],
    "zoom": 8.5,
    "bounds": [
      [
        8,
        71.5
      ],
      [
        12.5,
        74
      ]
    ],
    "districts": [
      {
        "id": "kavaratti",
        "name": "Kavaratti",
        "center": [
          10.5667,
          72.6417
        ],
        "zoom": 13,
        "keywords": [
          "kavaratti",
          "682555"
        ]
      },
      {
        "id": "agatti",
        "name": "Agatti",
        "center": [
          10.85,
          72.1833
        ],
        "zoom": 13,
        "keywords": [
          "agatti",
          "airport lakshadweep",
          "682553"
        ]
      },
      {
        "id": "minicoy",
        "name": "Minicoy",
        "center": [
          8.2833,
          73.05
        ],
        "zoom": 13,
        "keywords": [
          "minicoy",
          "682559"
        ]
      },
      {
        "id": "andrott",
        "name": "Andrott",
        "center": [
          10.8167,
          73.6667
        ],
        "zoom": 13,
        "keywords": [
          "andrott"
        ]
      }
    ]
  },
  {
    "id": "madhya-pradesh",
    "name": "Madhya Pradesh",
    "center": [
      22.9734,
      78.6569
    ],
    "zoom": 6.8,
    "bounds": [
      [
        21,
        74
      ],
      [
        26.9,
        82.8
      ]
    ],
    "districts": [
      {
        "id": "bhopal",
        "name": "Bhopal",
        "center": [
          23.2599,
          77.4126
        ],
        "zoom": 12,
        "keywords": [
          "bhopal",
          "arera colony",
          "mp nagar",
          "kolar",
          "462001"
        ]
      },
      {
        "id": "indore",
        "name": "Indore",
        "center": [
          22.7196,
          75.8577
        ],
        "zoom": 12,
        "keywords": [
          "indore",
          "vijay nagar",
          "palasia",
          "rajwada",
          "452001"
        ]
      },
      {
        "id": "gwalior",
        "name": "Gwalior",
        "center": [
          26.2183,
          78.1828
        ],
        "zoom": 12,
        "keywords": [
          "gwalior",
          "lashkar",
          "morar",
          "474001"
        ]
      },
      {
        "id": "jabalpur",
        "name": "Jabalpur",
        "center": [
          23.1815,
          79.9864
        ],
        "zoom": 12,
        "keywords": [
          "jabalpur",
          "civil lines",
          "482001"
        ]
      },
      {
        "id": "ujjain",
        "name": "Ujjain",
        "center": [
          23.1765,
          75.7885
        ],
        "zoom": 12,
        "keywords": [
          "ujjain",
          "mahakal",
          "456001"
        ]
      },
      {
        "id": "sagar",
        "name": "Sagar",
        "center": [
          23.8388,
          78.7378
        ],
        "zoom": 12,
        "keywords": [
          "sagar"
        ]
      },
      {
        "id": "rewa",
        "name": "Rewa",
        "center": [
          24.5362,
          81.3037
        ],
        "zoom": 12,
        "keywords": [
          "rewa"
        ]
      },
      {
        "id": "satna",
        "name": "Satna",
        "center": [
          24.58,
          80.83
        ],
        "zoom": 12,
        "keywords": [
          "satna"
        ]
      },
      {
        "id": "ratlam",
        "name": "Ratlam",
        "center": [
          23.3315,
          75.0367
        ],
        "zoom": 12,
        "keywords": [
          "ratlam"
        ]
      }
    ]
  },
  {
    "id": "maharashtra",
    "name": "Maharashtra",
    "center": [
      19.7515,
      75.7139
    ],
    "zoom": 7,
    "bounds": [
      [
        15.6,
        72.6
      ],
      [
        22.1,
        80.9
      ]
    ],
    "districts": [
      {
        "id": "mumbai-city",
        "name": "Mumbai City",
        "center": [
          18.9388,
          72.8354
        ],
        "zoom": 13,
        "keywords": [
          "mumbai",
          "colaba",
          "nariman point",
          "dadar",
          "byculla",
          "400001"
        ]
      },
      {
        "id": "mumbai-suburban",
        "name": "Mumbai Suburban",
        "center": [
          19.1136,
          72.8697
        ],
        "zoom": 12,
        "keywords": [
          "andheri",
          "bandra",
          "borivali",
          "ghatkopar",
          "kurla",
          "malad",
          "400050"
        ]
      },
      {
        "id": "pune",
        "name": "Pune",
        "center": [
          18.5204,
          73.8567
        ],
        "zoom": 12,
        "keywords": [
          "pune",
          "shivajinagar",
          "kothrud",
          "hinjawadi",
          "viman nagar",
          "wakad",
          "411001"
        ]
      },
      {
        "id": "nagpur",
        "name": "Nagpur",
        "center": [
          21.1458,
          79.0882
        ],
        "zoom": 12,
        "keywords": [
          "nagpur",
          "sitabuldi",
          "dharampeth",
          "civil lines",
          "440001"
        ]
      },
      {
        "id": "thane",
        "name": "Thane",
        "center": [
          19.2183,
          72.9781
        ],
        "zoom": 12,
        "keywords": [
          "thane",
          "ghodbunder",
          "naupada",
          "majiwada",
          "400601"
        ]
      },
      {
        "id": "navi-mumbai",
        "name": "Navi Mumbai",
        "center": [
          19.033,
          73.0297
        ],
        "zoom": 12,
        "keywords": [
          "navi mumbai",
          "vashi",
          "nerul",
          "kharghar",
          "belapur",
          "400703"
        ]
      },
      {
        "id": "nashik",
        "name": "Nashik",
        "center": [
          19.9975,
          73.7898
        ],
        "zoom": 12,
        "keywords": [
          "nashik",
          "panchavati",
          "cidco",
          "422001"
        ]
      },
      {
        "id": "aurangabad",
        "name": "Chhatrapati Sambhajinagar (Aurangabad)",
        "center": [
          19.8762,
          75.3433
        ],
        "zoom": 12,
        "keywords": [
          "aurangabad",
          "sambhajinagar",
          "431001"
        ]
      },
      {
        "id": "solapur",
        "name": "Solapur",
        "center": [
          17.6599,
          75.9064
        ],
        "zoom": 12,
        "keywords": [
          "solapur",
          "413001"
        ]
      },
      {
        "id": "kolhapur",
        "name": "Kolhapur",
        "center": [
          16.705,
          74.2433
        ],
        "zoom": 12,
        "keywords": [
          "kolhapur",
          "416001"
        ]
      },
      {
        "id": "amravati",
        "name": "Amravati",
        "center": [
          20.9374,
          77.7796
        ],
        "zoom": 12,
        "keywords": [
          "amravati"
        ]
      },
      {
        "id": "nanded",
        "name": "Nanded",
        "center": [
          19.1383,
          77.321
        ],
        "zoom": 12,
        "keywords": [
          "nanded"
        ]
      },
      {
        "id": "jalgaon",
        "name": "Jalgaon",
        "center": [
          21.0077,
          75.5626
        ],
        "zoom": 12,
        "keywords": [
          "jalgaon"
        ]
      },
      {
        "id": "satara",
        "name": "Satara",
        "center": [
          17.6805,
          73.9934
        ],
        "zoom": 12,
        "keywords": [
          "satara"
        ]
      }
    ]
  },
  {
    "id": "manipur",
    "name": "Manipur",
    "center": [
      24.6637,
      93.9063
    ],
    "zoom": 8,
    "bounds": [
      [
        23.8,
        93
      ],
      [
        25.7,
        94.8
      ]
    ],
    "districts": [
      {
        "id": "imphal-west",
        "name": "Imphal West",
        "center": [
          24.817,
          93.9368
        ],
        "zoom": 13,
        "keywords": [
          "imphal",
          "imphal west",
          "795001"
        ]
      },
      {
        "id": "imphal-east",
        "name": "Imphal East (Porompat)",
        "center": [
          24.82,
          93.96
        ],
        "zoom": 13,
        "keywords": [
          "imphal east",
          "porompat"
        ]
      },
      {
        "id": "churachandpur",
        "name": "Churachandpur",
        "center": [
          24.3333,
          93.6667
        ],
        "zoom": 12,
        "keywords": [
          "churachandpur"
        ]
      },
      {
        "id": "thoubal",
        "name": "Thoubal",
        "center": [
          24.63,
          94.01
        ],
        "zoom": 12,
        "keywords": [
          "thoubal"
        ]
      },
      {
        "id": "bishnupur",
        "name": "Bishnupur",
        "center": [
          24.63,
          93.76
        ],
        "zoom": 12,
        "keywords": [
          "bishnupur"
        ]
      }
    ]
  },
  {
    "id": "meghalaya",
    "name": "Meghalaya",
    "center": [
      25.467,
      91.3662
    ],
    "zoom": 8,
    "bounds": [
      [
        25,
        89.8
      ],
      [
        26.1,
        92.8
      ]
    ],
    "districts": [
      {
        "id": "east-khasi-hills",
        "name": "East Khasi Hills (Shillong)",
        "center": [
          25.5788,
          91.8933
        ],
        "zoom": 12,
        "keywords": [
          "shillong",
          "khasi hills",
          "police bazar",
          "793001"
        ]
      },
      {
        "id": "west-garo-hills",
        "name": "West Garo Hills (Tura)",
        "center": [
          25.5138,
          90.2201
        ],
        "zoom": 12,
        "keywords": [
          "tura",
          "garo hills"
        ]
      },
      {
        "id": "ri-bhoi",
        "name": "Ri-Bhoi (Nongpoh)",
        "center": [
          25.9,
          91.88
        ],
        "zoom": 12,
        "keywords": [
          "nongpoh",
          "ri-bhoi"
        ]
      },
      {
        "id": "west-khasi-hills",
        "name": "West Khasi Hills (Nongstoin)",
        "center": [
          25.52,
          91.27
        ],
        "zoom": 12,
        "keywords": [
          "nongstoin"
        ]
      }
    ]
  },
  {
    "id": "mizoram",
    "name": "Mizoram",
    "center": [
      23.1645,
      92.9376
    ],
    "zoom": 7.8,
    "bounds": [
      [
        21.9,
        92.2
      ],
      [
        24.5,
        93.5
      ]
    ],
    "districts": [
      {
        "id": "aizawl",
        "name": "Aizawl",
        "center": [
          23.7271,
          92.7176
        ],
        "zoom": 12,
        "keywords": [
          "aizawl",
          "chanmari",
          "durtlang",
          "796001"
        ]
      },
      {
        "id": "lunglei",
        "name": "Lunglei",
        "center": [
          22.88,
          92.73
        ],
        "zoom": 12,
        "keywords": [
          "lunglei",
          "796701"
        ]
      },
      {
        "id": "champhai",
        "name": "Champhai",
        "center": [
          23.47,
          93.33
        ],
        "zoom": 12,
        "keywords": [
          "champhai"
        ]
      },
      {
        "id": "kolasib",
        "name": "Kolasib",
        "center": [
          24.23,
          92.68
        ],
        "zoom": 12,
        "keywords": [
          "kolasib"
        ]
      }
    ]
  },
  {
    "id": "nagaland",
    "name": "Nagaland",
    "center": [
      26.1584,
      94.5624
    ],
    "zoom": 8,
    "bounds": [
      [
        25.2,
        93.3
      ],
      [
        27,
        95.3
      ]
    ],
    "districts": [
      {
        "id": "kohima",
        "name": "Kohima",
        "center": [
          25.6751,
          94.1086
        ],
        "zoom": 12,
        "keywords": [
          "kohima",
          "797001"
        ]
      },
      {
        "id": "dimapur",
        "name": "Dimapur",
        "center": [
          25.9095,
          93.7266
        ],
        "zoom": 12,
        "keywords": [
          "dimapur",
          "chumukedima",
          "797112"
        ]
      },
      {
        "id": "mokokchung",
        "name": "Mokokchung",
        "center": [
          26.3248,
          94.516
        ],
        "zoom": 12,
        "keywords": [
          "mokokchung"
        ]
      },
      {
        "id": "tuensang",
        "name": "Tuensang",
        "center": [
          26.28,
          94.83
        ],
        "zoom": 12,
        "keywords": [
          "tuensang"
        ]
      },
      {
        "id": "mon",
        "name": "Mon",
        "center": [
          26.75,
          95.1
        ],
        "zoom": 12,
        "keywords": [
          "mon"
        ]
      },
      {
        "id": "wokha",
        "name": "Wokha",
        "center": [
          26.1,
          94.27
        ],
        "zoom": 12,
        "keywords": [
          "wokha"
        ]
      }
    ]
  },
  {
    "id": "delhi",
    "name": "NCT of Delhi",
    "center": [
      28.6139,
      77.209
    ],
    "zoom": 11,
    "bounds": [
      [
        28.4,
        76.8
      ],
      [
        28.9,
        77.4
      ]
    ],
    "districts": [
      {
        "id": "new-delhi",
        "name": "New Delhi",
        "center": [
          28.6139,
          77.209
        ],
        "zoom": 13,
        "keywords": [
          "new delhi",
          "connaught place",
          "cp",
          "india gate",
          "central delhi",
          "chanakyapuri",
          "110001"
        ]
      },
      {
        "id": "south-delhi",
        "name": "South Delhi",
        "center": [
          28.5355,
          77.209
        ],
        "zoom": 13,
        "keywords": [
          "south delhi",
          "saket",
          "hauz khas",
          "lajpat nagar",
          "greater kailash",
          "gk",
          "110017"
        ]
      },
      {
        "id": "north-delhi",
        "name": "North Delhi",
        "center": [
          28.7041,
          77.1025
        ],
        "zoom": 13,
        "keywords": [
          "north delhi",
          "rohini",
          "pitampura",
          "model town delhi",
          "civil lines delhi",
          "110085"
        ]
      },
      {
        "id": "east-delhi",
        "name": "East Delhi",
        "center": [
          28.628,
          77.295
        ],
        "zoom": 13,
        "keywords": [
          "east delhi",
          "laxmi nagar",
          "mayur vihar",
          "prete vihar",
          "anand vihar",
          "110091"
        ]
      },
      {
        "id": "west-delhi",
        "name": "West Delhi (Dwarka)",
        "center": [
          28.5921,
          77.046
        ],
        "zoom": 13,
        "keywords": [
          "dwarka",
          "janakpuri",
          "west delhi",
          "tilak nagar",
          "rajouri garden",
          "punjabi bagh",
          "110075"
        ]
      },
      {
        "id": "central-delhi",
        "name": "Central Delhi",
        "center": [
          28.6448,
          77.2167
        ],
        "zoom": 13,
        "keywords": [
          "central delhi",
          "karol bagh",
          "daryaganj",
          "chandni chowk",
          "pahar ganj",
          "110005"
        ]
      },
      {
        "id": "south-west-delhi",
        "name": "South West Delhi (Vasant Kunj)",
        "center": [
          28.52,
          77.15
        ],
        "zoom": 13,
        "keywords": [
          "vasant kunj",
          "vasant vihar",
          "mahipalpur",
          "rk puram"
        ]
      },
      {
        "id": "north-west-delhi",
        "name": "North West Delhi",
        "center": [
          28.75,
          77.05
        ],
        "zoom": 12,
        "keywords": [
          "north west delhi",
          "narela",
          "kanjhawala",
          "bawana"
        ]
      },
      {
        "id": "north-east-delhi",
        "name": "North East Delhi",
        "center": [
          28.7,
          77.27
        ],
        "zoom": 13,
        "keywords": [
          "seelampur",
          "yamuna vihar",
          "shahdara"
        ]
      },
      {
        "id": "south-east-delhi",
        "name": "South East Delhi (Okhla)",
        "center": [
          28.56,
          77.28
        ],
        "zoom": 13,
        "keywords": [
          "okhla",
          "badarpur",
          "kalka ji",
          "sarita vihar"
        ]
      }
    ]
  },
  {
    "id": "odisha",
    "name": "Odisha",
    "center": [
      20.9517,
      85.0985
    ],
    "zoom": 7,
    "bounds": [
      [
        17.8,
        81.3
      ],
      [
        22.6,
        87.5
      ]
    ],
    "districts": [
      {
        "id": "khordha",
        "name": "Khordha (Bhubaneswar)",
        "center": [
          20.2961,
          85.8245
        ],
        "zoom": 12,
        "keywords": [
          "bhubaneswar",
          "khordha",
          "saheed nagar",
          "patia",
          "751001"
        ]
      },
      {
        "id": "cuttack",
        "name": "Cuttack",
        "center": [
          20.4625,
          85.8828
        ],
        "zoom": 12,
        "keywords": [
          "cuttack",
          "badambadi",
          "753001"
        ]
      },
      {
        "id": "sundargarh",
        "name": "Sundargarh (Rourkela)",
        "center": [
          22.2604,
          84.8536
        ],
        "zoom": 12,
        "keywords": [
          "rourkela",
          "sundargarh",
          "nit rourkela",
          "769001"
        ]
      },
      {
        "id": "puri",
        "name": "Puri",
        "center": [
          19.8135,
          85.8312
        ],
        "zoom": 12,
        "keywords": [
          "puri",
          "jagannath",
          "752001"
        ]
      },
      {
        "id": "ganjam",
        "name": "Ganjam (Berhampur)",
        "center": [
          19.315,
          84.7941
        ],
        "zoom": 12,
        "keywords": [
          "berhampur",
          "ganjam",
          "760001"
        ]
      },
      {
        "id": "sambalpur",
        "name": "Sambalpur",
        "center": [
          21.4669,
          83.9812
        ],
        "zoom": 12,
        "keywords": [
          "sambalpur",
          "burla",
          "768001"
        ]
      },
      {
        "id": "balasore",
        "name": "Balasore",
        "center": [
          21.4934,
          86.9135
        ],
        "zoom": 12,
        "keywords": [
          "balasore",
          "baleshwar"
        ]
      },
      {
        "id": "angul",
        "name": "Angul",
        "center": [
          20.84,
          85.1
        ],
        "zoom": 12,
        "keywords": [
          "angul"
        ]
      }
    ]
  },
  {
    "id": "puducherry",
    "name": "Puducherry",
    "center": [
      11.9416,
      79.8083
    ],
    "zoom": 11,
    "bounds": [
      [
        11.75,
        79.6
      ],
      [
        12.1,
        80
      ]
    ],
    "districts": [
      {
        "id": "puducherry-city",
        "name": "Puducherry (Pondicherry)",
        "center": [
          11.9416,
          79.8083
        ],
        "zoom": 13,
        "keywords": [
          "puducherry",
          "pondicherry",
          "white town",
          "auroville",
          "promenade",
          "605001"
        ]
      },
      {
        "id": "karaikal",
        "name": "Karaikal",
        "center": [
          10.9254,
          79.838
        ],
        "zoom": 12,
        "keywords": [
          "karaikal",
          "609602"
        ]
      },
      {
        "id": "mahe",
        "name": "Mahe",
        "center": [
          11.7,
          75.53
        ],
        "zoom": 13,
        "keywords": [
          "mahe",
          "673310"
        ]
      },
      {
        "id": "yanam",
        "name": "Yanam",
        "center": [
          16.73,
          82.21
        ],
        "zoom": 13,
        "keywords": [
          "yanam",
          "533464"
        ]
      }
    ]
  },
  {
    "id": "punjab",
    "name": "Punjab",
    "center": [
      31.1471,
      75.3412
    ],
    "zoom": 8,
    "bounds": [
      [
        29.5,
        73.8
      ],
      [
        32.5,
        76.9
      ]
    ],
    "districts": [
      {
        "id": "kapurthala",
        "name": "Kapurthala (Phagwara)",
        "center": [
          31.2515,
          75.7047
        ],
        "zoom": 13,
        "keywords": [
          "phagwara",
          "kapurthala",
          "chiheru",
          "law gate",
          "khusropur",
          "144411",
          "144401"
        ]
      },
      {
        "id": "jalandhar",
        "name": "Jalandhar",
        "center": [
          31.326,
          75.5762
        ],
        "zoom": 12,
        "keywords": [
          "jalandhar",
          "cantt",
          "model town",
          "rama mandi",
          "basti",
          "144001"
        ]
      },
      {
        "id": "ludhiana",
        "name": "Ludhiana",
        "center": [
          30.901,
          75.8573
        ],
        "zoom": 12,
        "keywords": [
          "ludhiana",
          "sarabha nagar",
          "ferozepur road",
          "model town ludhiana",
          "141001"
        ]
      },
      {
        "id": "amritsar",
        "name": "Amritsar",
        "center": [
          31.634,
          74.8723
        ],
        "zoom": 12,
        "keywords": [
          "amritsar",
          "golden temple",
          "ranjit avenue",
          "civil lines amritsar",
          "143001"
        ]
      },
      {
        "id": "mohali",
        "name": "SAS Nagar (Mohali)",
        "center": [
          30.7046,
          76.7179
        ],
        "zoom": 12,
        "keywords": [
          "mohali",
          "sas nagar",
          "sector 62",
          "sector 70",
          "sector 82",
          "160055"
        ]
      },
      {
        "id": "patiala",
        "name": "Patiala",
        "center": [
          30.3398,
          76.3869
        ],
        "zoom": 12,
        "keywords": [
          "patiala",
          "thapar",
          "baradari",
          "leela bhawan",
          "147001"
        ]
      },
      {
        "id": "bathinda",
        "name": "Bathinda",
        "center": [
          30.211,
          74.9455
        ],
        "zoom": 12,
        "keywords": [
          "bathinda",
          "thermal",
          "civil station",
          "151001"
        ]
      },
      {
        "id": "hoshiarpur",
        "name": "Hoshiarpur",
        "center": [
          31.5273,
          75.9149
        ],
        "zoom": 12,
        "keywords": [
          "hoshiarpur",
          "dasuya",
          "mukerian",
          "146001"
        ]
      },
      {
        "id": "gurdaspur",
        "name": "Gurdaspur",
        "center": [
          32.0419,
          75.4053
        ],
        "zoom": 12,
        "keywords": [
          "gurdaspur",
          "batala",
          "derababa nanak",
          "143521"
        ]
      },
      {
        "id": "pathankot",
        "name": "Pathankot",
        "center": [
          32.2686,
          75.6529
        ],
        "zoom": 12,
        "keywords": [
          "pathankot",
          "shahpurkandi",
          "145001"
        ]
      },
      {
        "id": "firozpur",
        "name": "Firozpur",
        "center": [
          30.9237,
          74.6133
        ],
        "zoom": 12,
        "keywords": [
          "firozpur",
          "ferozepur",
          "152001"
        ]
      },
      {
        "id": "fazilka",
        "name": "Fazilka (Abohar)",
        "center": [
          30.4037,
          74.0254
        ],
        "zoom": 12,
        "keywords": [
          "fazilka",
          "abohar",
          "152123"
        ]
      },
      {
        "id": "faridkot",
        "name": "Faridkot",
        "center": [
          30.6769,
          74.7583
        ],
        "zoom": 12,
        "keywords": [
          "faridkot",
          "kotkapura",
          "151203"
        ]
      },
      {
        "id": "muktsar",
        "name": "Sri Muktsar Sahib",
        "center": [
          30.4762,
          74.5173
        ],
        "zoom": 12,
        "keywords": [
          "muktsar",
          "malout",
          "152026"
        ]
      },
      {
        "id": "moga",
        "name": "Moga",
        "center": [
          30.8165,
          75.1717
        ],
        "zoom": 12,
        "keywords": [
          "moga",
          "bagha purana",
          "142001"
        ]
      },
      {
        "id": "mansa",
        "name": "Mansa",
        "center": [
          29.9984,
          75.3934
        ],
        "zoom": 12,
        "keywords": [
          "mansa",
          "budhlada",
          "151505"
        ]
      },
      {
        "id": "sangrur",
        "name": "Sangrur",
        "center": [
          30.2458,
          75.8421
        ],
        "zoom": 12,
        "keywords": [
          "sangrur",
          "sunam",
          "dhuri",
          "148001"
        ]
      },
      {
        "id": "malerkotla",
        "name": "Malerkotla",
        "center": [
          30.5255,
          75.8901
        ],
        "zoom": 12,
        "keywords": [
          "malerkotla",
          "amargarh",
          "148023"
        ]
      },
      {
        "id": "barnala",
        "name": "Barnala",
        "center": [
          30.3819,
          75.5468
        ],
        "zoom": 12,
        "keywords": [
          "barnala",
          "tapa",
          "148101"
        ]
      },
      {
        "id": "fatehgarh-sahib",
        "name": "Fatehgarh Sahib (Sirhind)",
        "center": [
          30.6431,
          76.398
        ],
        "zoom": 12,
        "keywords": [
          "fatehgarh sahib",
          "sirhind",
          "mandi gobindgarh",
          "140406"
        ]
      },
      {
        "id": "rupnagar",
        "name": "Rupnagar (Ropar)",
        "center": [
          30.9664,
          76.5331
        ],
        "zoom": 12,
        "keywords": [
          "rupnagar",
          "ropar",
          "iit ropar",
          "morinda",
          "140001"
        ]
      },
      {
        "id": "nawanshahr",
        "name": "SBS Nagar (Nawanshahr)",
        "center": [
          31.1256,
          76.1187
        ],
        "zoom": 12,
        "keywords": [
          "nawanshahr",
          "sbs nagar",
          "shahid bhagat singh",
          "balachaur",
          "144514"
        ]
      },
      {
        "id": "tarn-taran",
        "name": "Tarn Taran",
        "center": [
          31.452,
          74.9255
        ],
        "zoom": 12,
        "keywords": [
          "tarn taran",
          "khadoor sahib",
          "patti",
          "143401"
        ]
      }
    ]
  },
  {
    "id": "rajasthan",
    "name": "Rajasthan",
    "center": [
      27.0238,
      74.2179
    ],
    "zoom": 6.8,
    "bounds": [
      [
        23,
        69.5
      ],
      [
        30.2,
        78.3
      ]
    ],
    "districts": [
      {
        "id": "jaipur",
        "name": "Jaipur",
        "center": [
          26.9124,
          75.7873
        ],
        "zoom": 12,
        "keywords": [
          "jaipur",
          "pink city",
          "c-scheme",
          "vaishali nagar",
          "mansarovar",
          "malviya nagar",
          "302001"
        ]
      },
      {
        "id": "jodhpur",
        "name": "Jodhpur",
        "center": [
          26.2389,
          73.0243
        ],
        "zoom": 12,
        "keywords": [
          "jodhpur",
          "sardarpura",
          "shastri nagar",
          "342001"
        ]
      },
      {
        "id": "udaipur",
        "name": "Udaipur",
        "center": [
          24.5854,
          73.7125
        ],
        "zoom": 12,
        "keywords": [
          "udaipur",
          "fateh sagar",
          "sukhadia circle",
          "313001"
        ]
      },
      {
        "id": "kota",
        "name": "Kota",
        "center": [
          25.2138,
          75.8648
        ],
        "zoom": 12,
        "keywords": [
          "kota",
          "talwandi",
          "vigyan nagar",
          "324005"
        ]
      },
      {
        "id": "ajmer",
        "name": "Ajmer",
        "center": [
          26.4499,
          74.6399
        ],
        "zoom": 12,
        "keywords": [
          "ajmer",
          "pushkar",
          "305001"
        ]
      },
      {
        "id": "bikaner",
        "name": "Bikaner",
        "center": [
          28.0229,
          73.3119
        ],
        "zoom": 12,
        "keywords": [
          "bikaner",
          "334001"
        ]
      },
      {
        "id": "alwar",
        "name": "Alwar",
        "center": [
          27.553,
          76.6346
        ],
        "zoom": 12,
        "keywords": [
          "alwar",
          "bhiwadi",
          "neemrana",
          "301001"
        ]
      },
      {
        "id": "bhilwara",
        "name": "Bhilwara",
        "center": [
          25.3407,
          74.6313
        ],
        "zoom": 12,
        "keywords": [
          "bhilwara",
          "311001"
        ]
      },
      {
        "id": "sikar",
        "name": "Sikar",
        "center": [
          27.6094,
          75.1398
        ],
        "zoom": 12,
        "keywords": [
          "sikar",
          "332001"
        ]
      },
      {
        "id": "bharatpur",
        "name": "Bharatpur",
        "center": [
          27.2152,
          77.503
        ],
        "zoom": 12,
        "keywords": [
          "bharatpur"
        ]
      }
    ]
  },
  {
    "id": "sikkim",
    "name": "Sikkim",
    "center": [
      27.533,
      88.5122
    ],
    "zoom": 8.5,
    "bounds": [
      [
        27,
        88
      ],
      [
        28.1,
        88.9
      ]
    ],
    "districts": [
      {
        "id": "gangtok",
        "name": "Gangtok",
        "center": [
          27.3389,
          88.6065
        ],
        "zoom": 13,
        "keywords": [
          "gangtok",
          "mg marg",
          "deorali",
          "737101"
        ]
      },
      {
        "id": "namchi",
        "name": "Namchi",
        "center": [
          27.1667,
          88.35
        ],
        "zoom": 12,
        "keywords": [
          "namchi",
          "south sikkim",
          "737126"
        ]
      },
      {
        "id": "gyalshing",
        "name": "Gyalshing (Pelling)",
        "center": [
          27.28,
          88.23
        ],
        "zoom": 12,
        "keywords": [
          "gyalshing",
          "pelling"
        ]
      },
      {
        "id": "mangan",
        "name": "Mangan",
        "center": [
          27.51,
          88.53
        ],
        "zoom": 12,
        "keywords": [
          "mangan",
          "north sikkim"
        ]
      },
      {
        "id": "pakyong",
        "name": "Pakyong",
        "center": [
          27.23,
          88.58
        ],
        "zoom": 12,
        "keywords": [
          "pakyong",
          "airport"
        ]
      },
      {
        "id": "soreng",
        "name": "Soreng",
        "center": [
          27.18,
          88.2
        ],
        "zoom": 12,
        "keywords": [
          "soreng"
        ]
      }
    ]
  },
  {
    "id": "tamil-nadu",
    "name": "Tamil Nadu",
    "center": [
      11.1271,
      78.6569
    ],
    "zoom": 7,
    "bounds": [
      [
        8,
        76.2
      ],
      [
        13.6,
        80.4
      ]
    ],
    "districts": [
      {
        "id": "chennai",
        "name": "Chennai",
        "center": [
          13.0827,
          80.2707
        ],
        "zoom": 12,
        "keywords": [
          "chennai",
          "madras",
          "t nagar",
          "mylapore",
          "anna nagar",
          "guindy",
          "velachery",
          "adyar",
          "omr",
          "600001"
        ]
      },
      {
        "id": "coimbatore",
        "name": "Coimbatore",
        "center": [
          11.0168,
          76.9558
        ],
        "zoom": 12,
        "keywords": [
          "coimbatore",
          "rs puram",
          "gandhipuram",
          "peelamedu",
          "saravanampatti",
          "641001"
        ]
      },
      {
        "id": "madurai",
        "name": "Madurai",
        "center": [
          9.9252,
          78.1198
        ],
        "zoom": 12,
        "keywords": [
          "madurai",
          "meenakshi amman",
          "anna nagar madurai",
          "625001"
        ]
      },
      {
        "id": "tiruchirappalli",
        "name": "Tiruchirappalli (Trichy)",
        "center": [
          10.7905,
          78.7047
        ],
        "zoom": 12,
        "keywords": [
          "trichy",
          "tiruchirappalli",
          "thillai nagar",
          "srirangam",
          "620001"
        ]
      },
      {
        "id": "salem",
        "name": "Salem",
        "center": [
          11.6643,
          78.146
        ],
        "zoom": 12,
        "keywords": [
          "salem",
          "four roads",
          "shevapet",
          "636001"
        ]
      },
      {
        "id": "tirunelveli",
        "name": "Tirunelveli",
        "center": [
          8.7139,
          77.7567
        ],
        "zoom": 12,
        "keywords": [
          "tirunelveli",
          "palayamkottai",
          "627001"
        ]
      },
      {
        "id": "tiruppur",
        "name": "Tiruppur",
        "center": [
          11.1085,
          77.3411
        ],
        "zoom": 12,
        "keywords": [
          "tiruppur",
          "641601"
        ]
      },
      {
        "id": "erode",
        "name": "Erode",
        "center": [
          11.341,
          77.7172
        ],
        "zoom": 12,
        "keywords": [
          "erode",
          "perundurai",
          "638001"
        ]
      },
      {
        "id": "vellore",
        "name": "Vellore",
        "center": [
          12.9165,
          79.1325
        ],
        "zoom": 12,
        "keywords": [
          "vellore",
          "vit vellore",
          "katpadi",
          "632001"
        ]
      },
      {
        "id": "kanchipuram",
        "name": "Kanchipuram",
        "center": [
          12.8342,
          79.7036
        ],
        "zoom": 12,
        "keywords": [
          "kanchipuram",
          "sriperumbudur",
          "631501"
        ]
      },
      {
        "id": "thanjavur",
        "name": "Thanjavur",
        "center": [
          10.787,
          79.1378
        ],
        "zoom": 12,
        "keywords": [
          "thanjavur",
          "tanjore",
          "613001"
        ]
      },
      {
        "id": "dindigul",
        "name": "Dindigul",
        "center": [
          10.3673,
          77.9803
        ],
        "zoom": 12,
        "keywords": [
          "dindigul",
          "kodaikanal"
        ]
      },
      {
        "id": "kanyakumari",
        "name": "Kanniyakumari (Nagercoil)",
        "center": [
          8.1833,
          77.4119
        ],
        "zoom": 12,
        "keywords": [
          "kanyakumari",
          "nagercoil",
          "629001"
        ]
      }
    ]
  },
  {
    "id": "telangana",
    "name": "Telangana",
    "center": [
      17.8749,
      78.1008
    ],
    "zoom": 7.8,
    "bounds": [
      [
        15.8,
        77.2
      ],
      [
        19.9,
        81.8
      ]
    ],
    "districts": [
      {
        "id": "hyderabad",
        "name": "Hyderabad",
        "center": [
          17.385,
          78.4867
        ],
        "zoom": 12,
        "keywords": [
          "hyderabad",
          "charminar",
          "banjara hills",
          "jubilee hills",
          "ameerpet",
          "somajiguda",
          "hitec city",
          "kondapur",
          "500001"
        ]
      },
      {
        "id": "secunderabad",
        "name": "Secunderabad",
        "center": [
          17.4399,
          78.4983
        ],
        "zoom": 13,
        "keywords": [
          "secunderabad",
          "patny",
          "clock tower",
          "station road",
          "railway station",
          "tarnaka",
          "500003"
        ]
      },
      {
        "id": "medchal-malkajgiri",
        "name": "Medchal-Malkajgiri",
        "center": [
          17.4867,
          78.4054
        ],
        "zoom": 12,
        "keywords": [
          "kukatpally",
          "kphb",
          "malkajgiri",
          "medchal",
          "alwal",
          "kompally",
          "ecil",
          "500072"
        ]
      },
      {
        "id": "rangareddy",
        "name": "Rangareddy",
        "center": [
          17.22,
          78.43
        ],
        "zoom": 11,
        "keywords": [
          "rangareddy",
          "shamshabad",
          "gachibowli",
          "rajendranagar",
          "shadnagar",
          "ibrahimpatnam",
          "500032"
        ]
      },
      {
        "id": "sangareddy",
        "name": "Sangareddy",
        "center": [
          17.619,
          78.0814
        ],
        "zoom": 12,
        "keywords": [
          "sangareddy",
          "patancheru",
          "iit hyderabad",
          "zahira bad",
          "502001"
        ]
      },
      {
        "id": "warangal",
        "name": "Warangal",
        "center": [
          17.9784,
          79.5941
        ],
        "zoom": 12,
        "keywords": [
          "warangal",
          "warangal fort",
          "506001"
        ]
      },
      {
        "id": "hanumakonda",
        "name": "Hanumakonda",
        "center": [
          18.0135,
          79.563
        ],
        "zoom": 12,
        "keywords": [
          "hanumakonda",
          "kazipet",
          "nit warangal",
          "506004"
        ]
      },
      {
        "id": "karimnagar",
        "name": "Karimnagar",
        "center": [
          18.4386,
          79.1288
        ],
        "zoom": 12,
        "keywords": [
          "karimnagar",
          "kothapally",
          "505001"
        ]
      },
      {
        "id": "nizamabad",
        "name": "Nizamabad",
        "center": [
          18.6725,
          78.0941
        ],
        "zoom": 12,
        "keywords": [
          "nizamabad",
          "bodhan",
          "armur",
          "503001"
        ]
      },
      {
        "id": "khammam",
        "name": "Khammam",
        "center": [
          17.2473,
          80.1514
        ],
        "zoom": 12,
        "keywords": [
          "khammam",
          "wyra",
          "507001"
        ]
      },
      {
        "id": "nalgonda",
        "name": "Nalgonda",
        "center": [
          17.0575,
          79.2684
        ],
        "zoom": 12,
        "keywords": [
          "nalgonda",
          "miryalaguda",
          "508001"
        ]
      },
      {
        "id": "suryapet",
        "name": "Suryapet",
        "center": [
          17.14,
          79.62
        ],
        "zoom": 12,
        "keywords": [
          "suryapet",
          "kodad"
        ]
      },
      {
        "id": "mahbubnagar",
        "name": "Mahbubnagar",
        "center": [
          16.7488,
          77.9856
        ],
        "zoom": 12,
        "keywords": [
          "mahbubnagar",
          "palamoor",
          "509001"
        ]
      },
      {
        "id": "siddipet",
        "name": "Siddipet",
        "center": [
          18.1018,
          78.852
        ],
        "zoom": 12,
        "keywords": [
          "siddipet",
          "gajwel",
          "502103"
        ]
      },
      {
        "id": "vikarabad",
        "name": "Vikarabad",
        "center": [
          17.3364,
          77.9048
        ],
        "zoom": 12,
        "keywords": [
          "vikarabad",
          "anantagiri"
        ]
      },
      {
        "id": "kamareddy",
        "name": "Kamareddy",
        "center": [
          18.32,
          78.34
        ],
        "zoom": 12,
        "keywords": [
          "kamareddy",
          "banswada"
        ]
      },
      {
        "id": "medak",
        "name": "Medak",
        "center": [
          18.0461,
          78.2618
        ],
        "zoom": 12,
        "keywords": [
          "medak",
          "church"
        ]
      },
      {
        "id": "jagtial",
        "name": "Jagtial",
        "center": [
          18.79,
          78.91
        ],
        "zoom": 12,
        "keywords": [
          "jagtial",
          "korutla",
          "metpally"
        ]
      },
      {
        "id": "peddapalli",
        "name": "Peddapalli (Ramagundam)",
        "center": [
          18.6167,
          79.3833
        ],
        "zoom": 12,
        "keywords": [
          "peddapalli",
          "ramagundam",
          "ntpc"
        ]
      },
      {
        "id": "mancherial",
        "name": "Mancherial",
        "center": [
          18.87,
          79.46
        ],
        "zoom": 12,
        "keywords": [
          "mancherial",
          "bellampalli"
        ]
      },
      {
        "id": "bhadradri-kothagudem",
        "name": "Bhadradri Kothagudem (Bhadrachalam)",
        "center": [
          17.55,
          80.61
        ],
        "zoom": 12,
        "keywords": [
          "kothagudem",
          "bhadrachalam"
        ]
      }
    ]
  },
  {
    "id": "tripura",
    "name": "Tripura",
    "center": [
      23.9408,
      91.9882
    ],
    "zoom": 8.5,
    "bounds": [
      [
        22.9,
        91.1
      ],
      [
        24.5,
        92.4
      ]
    ],
    "districts": [
      {
        "id": "west-tripura",
        "name": "West Tripura (Agartala)",
        "center": [
          23.8315,
          91.2868
        ],
        "zoom": 13,
        "keywords": [
          "agartala",
          "west tripura",
          "banamalipur",
          "799001"
        ]
      },
      {
        "id": "gomati",
        "name": "Gomati (Udaipur)",
        "center": [
          23.5333,
          91.4833
        ],
        "zoom": 12,
        "keywords": [
          "gomati",
          "udaipur tripura",
          "matabari"
        ]
      },
      {
        "id": "south-tripura",
        "name": "South Tripura (Belonia)",
        "center": [
          23.25,
          91.45
        ],
        "zoom": 12,
        "keywords": [
          "south tripura",
          "belonia"
        ]
      },
      {
        "id": "north-tripura",
        "name": "North Tripura (Dharmanagar)",
        "center": [
          24.38,
          92.17
        ],
        "zoom": 12,
        "keywords": [
          "dharmanagar",
          "north tripura"
        ]
      },
      {
        "id": "dhalai",
        "name": "Dhalai (Ambassa)",
        "center": [
          23.92,
          91.85
        ],
        "zoom": 12,
        "keywords": [
          "dhalai",
          "ambassa"
        ]
      },
      {
        "id": "unakoti",
        "name": "Unakoti (Kailashahar)",
        "center": [
          24.33,
          92
        ],
        "zoom": 12,
        "keywords": [
          "unakoti",
          "kailashahar"
        ]
      }
    ]
  },
  {
    "id": "uttar-pradesh",
    "name": "Uttar Pradesh",
    "center": [
      26.8467,
      80.9462
    ],
    "zoom": 6.8,
    "bounds": [
      [
        23.8,
        77
      ],
      [
        30.4,
        84.7
      ]
    ],
    "districts": [
      {
        "id": "lucknow",
        "name": "Lucknow",
        "center": [
          26.8467,
          80.9462
        ],
        "zoom": 12,
        "keywords": [
          "lucknow",
          "hazratganj",
          "gomti nagar",
          "alambagh",
          "indira nagar",
          "226001"
        ]
      },
      {
        "id": "kanpur-nagar",
        "name": "Kanpur Nagar",
        "center": [
          26.4499,
          80.3319
        ],
        "zoom": 12,
        "keywords": [
          "kanpur",
          "civil lines kanpur",
          "swaroop nagar",
          "kakadeo",
          "208001"
        ]
      },
      {
        "id": "gautam-buddha-nagar",
        "name": "Gautam Buddha Nagar (Noida)",
        "center": [
          28.5355,
          77.391
        ],
        "zoom": 12,
        "keywords": [
          "noida",
          "greater noida",
          "sector 18",
          "sector 62",
          "sector 137",
          "pari chowk",
          "201301"
        ]
      },
      {
        "id": "ghaziabad",
        "name": "Ghaziabad",
        "center": [
          28.6692,
          77.4538
        ],
        "zoom": 12,
        "keywords": [
          "ghaziabad",
          "indirapuram",
          "vaishali ghaziabad",
          "raj nagar",
          "crossings republik",
          "201001"
        ]
      },
      {
        "id": "varanasi",
        "name": "Varanasi",
        "center": [
          25.3176,
          82.9739
        ],
        "zoom": 12,
        "keywords": [
          "varanasi",
          "banaras",
          "kashi",
          "godowlia",
          "bhu",
          "assi ghat",
          "221001"
        ]
      },
      {
        "id": "prayagraj",
        "name": "Prayagraj (Allahabad)",
        "center": [
          25.4358,
          81.8463
        ],
        "zoom": 12,
        "keywords": [
          "prayagraj",
          "allahabad",
          "civil lines prayagraj",
          "sangam",
          "211001"
        ]
      },
      {
        "id": "agra",
        "name": "Agra",
        "center": [
          27.1767,
          78.0081
        ],
        "zoom": 12,
        "keywords": [
          "agra",
          "taj mahal",
          "sanjay place",
          "fatehabad road",
          "282001"
        ]
      },
      {
        "id": "meerut",
        "name": "Meerut",
        "center": [
          28.9845,
          77.7064
        ],
        "zoom": 12,
        "keywords": [
          "meerut",
          "shastri nagar meerut",
          "cantt meerut",
          "250001"
        ]
      },
      {
        "id": "bareilly",
        "name": "Bareilly",
        "center": [
          28.367,
          79.4304
        ],
        "zoom": 12,
        "keywords": [
          "bareilly",
          "civil lines bareilly",
          "243001"
        ]
      },
      {
        "id": "aligarh",
        "name": "Aligarh",
        "center": [
          27.8974,
          78.088
        ],
        "zoom": 12,
        "keywords": [
          "aligarh",
          "amu",
          "civil lines aligarh",
          "202001"
        ]
      },
      {
        "id": "moradabad",
        "name": "Moradabad",
        "center": [
          28.8356,
          78.7747
        ],
        "zoom": 12,
        "keywords": [
          "moradabad",
          "244001"
        ]
      },
      {
        "id": "gorakhpur",
        "name": "Gorakhpur",
        "center": [
          26.7606,
          83.3732
        ],
        "zoom": 12,
        "keywords": [
          "gorakhpur",
          "golghar",
          "273001"
        ]
      },
      {
        "id": "mathura",
        "name": "Mathura (Vrindavan)",
        "center": [
          27.4924,
          77.6737
        ],
        "zoom": 12,
        "keywords": [
          "mathura",
          "vrindavan",
          "281001"
        ]
      },
      {
        "id": "ayodhya",
        "name": "Ayodhya (Faizabad)",
        "center": [
          26.7922,
          82.1998
        ],
        "zoom": 12,
        "keywords": [
          "ayodhya",
          "faizabad",
          "ram mandir",
          "224001"
        ]
      },
      {
        "id": "jhansi",
        "name": "Jhansi",
        "center": [
          25.4484,
          78.5685
        ],
        "zoom": 12,
        "keywords": [
          "jhansi",
          "284001"
        ]
      },
      {
        "id": "saharanpur",
        "name": "Saharanpur",
        "center": [
          29.9675,
          77.551
        ],
        "zoom": 12,
        "keywords": [
          "saharanpur",
          "247001"
        ]
      },
      {
        "id": "muzaffarnagar",
        "name": "Muzaffarnagar",
        "center": [
          29.47,
          77.7
        ],
        "zoom": 12,
        "keywords": [
          "muzaffarnagar"
        ]
      },
      {
        "id": "firozabad",
        "name": "Firozabad",
        "center": [
          27.15,
          78.4
        ],
        "zoom": 12,
        "keywords": [
          "firozabad"
        ]
      }
    ]
  },
  {
    "id": "uttarakhand",
    "name": "Uttarakhand",
    "center": [
      30.0668,
      79.0193
    ],
    "zoom": 7.8,
    "bounds": [
      [
        28.7,
        77.5
      ],
      [
        31.5,
        81.1
      ]
    ],
    "districts": [
      {
        "id": "dehradun",
        "name": "Dehradun (Rishikesh)",
        "center": [
          30.3165,
          78.0322
        ],
        "zoom": 12,
        "keywords": [
          "dehradun",
          "rishikesh",
          "rajpur road",
          "clement town",
          "248001"
        ]
      },
      {
        "id": "haridwar",
        "name": "Haridwar (Roorkee)",
        "center": [
          29.9457,
          78.1642
        ],
        "zoom": 12,
        "keywords": [
          "haridwar",
          "roorkee",
          "iit roorkee",
          "har ki pauri",
          "249401"
        ]
      },
      {
        "id": "nainital",
        "name": "Nainital (Haldwani)",
        "center": [
          29.3919,
          79.4542
        ],
        "zoom": 12,
        "keywords": [
          "nainital",
          "haldwani",
          "mallital",
          "tallital",
          "263001"
        ]
      },
      {
        "id": "udham-singh-nagar",
        "name": "Udham Singh Nagar (Rudrapur)",
        "center": [
          28.98,
          79.4
        ],
        "zoom": 12,
        "keywords": [
          "rudrapur",
          "kashipur",
          "udham singh nagar",
          "263153"
        ]
      },
      {
        "id": "almora",
        "name": "Almora",
        "center": [
          29.596,
          79.659
        ],
        "zoom": 12,
        "keywords": [
          "almora",
          "ranikhet",
          "263601"
        ]
      },
      {
        "id": "pauri-garhwal",
        "name": "Pauri Garhwal (Kotdwar)",
        "center": [
          30.15,
          78.78
        ],
        "zoom": 12,
        "keywords": [
          "pauri",
          "kotdwar",
          "srinagar garhwal"
        ]
      },
      {
        "id": "tehri-garhwal",
        "name": "Tehri Garhwal",
        "center": [
          30.38,
          78.48
        ],
        "zoom": 12,
        "keywords": [
          "tehri",
          "chamba uttarakhand"
        ]
      },
      {
        "id": "chamoli",
        "name": "Chamoli (Badrinath)",
        "center": [
          30.41,
          79.32
        ],
        "zoom": 11,
        "keywords": [
          "chamoli",
          "gopeshwar",
          "badrinath",
          "joshimath"
        ]
      },
      {
        "id": "uttarkashi",
        "name": "Uttarkashi (Gangotri)",
        "center": [
          30.73,
          78.45
        ],
        "zoom": 11,
        "keywords": [
          "uttarkashi",
          "gangotri",
          "yamunotri"
        ]
      },
      {
        "id": "pithoragarh",
        "name": "Pithoragarh",
        "center": [
          29.58,
          80.22
        ],
        "zoom": 12,
        "keywords": [
          "pithoragarh"
        ]
      }
    ]
  },
  {
    "id": "west-bengal",
    "name": "West Bengal",
    "center": [
      22.9868,
      87.855
    ],
    "zoom": 7,
    "bounds": [
      [
        21.5,
        85.8
      ],
      [
        27.3,
        89.9
      ]
    ],
    "districts": [
      {
        "id": "kolkata",
        "name": "Kolkata",
        "center": [
          22.5726,
          88.3639
        ],
        "zoom": 12,
        "keywords": [
          "kolkata",
          "calcutta",
          "park street",
          "esplanade",
          "ballygunge",
          "alipore",
          "shyambazar",
          "700001"
        ]
      },
      {
        "id": "north-24-parganas",
        "name": "North 24 Parganas (Salt Lake)",
        "center": [
          22.6167,
          88.4
        ],
        "zoom": 12,
        "keywords": [
          "salt lake",
          "bidhannagar",
          "new town",
          "rajarhat",
          "barasat",
          "dum dum",
          "700091"
        ]
      },
      {
        "id": "south-24-parganas",
        "name": "South 24 Parganas (Alipore)",
        "center": [
          22.42,
          88.37
        ],
        "zoom": 11,
        "keywords": [
          "south 24 parganas",
          "jadavpur",
          "sonarpur",
          "baruipur"
        ]
      },
      {
        "id": "howrah",
        "name": "Howrah",
        "center": [
          22.5958,
          88.2636
        ],
        "zoom": 12,
        "keywords": [
          "howrah",
          "shibpur",
          "salkia",
          "711101"
        ]
      },
      {
        "id": "hooghly",
        "name": "Hooghly (Chinsurah)",
        "center": [
          22.9,
          88.39
        ],
        "zoom": 12,
        "keywords": [
          "hooghly",
          "chinsurah",
          "chandannagar",
          "serampore",
          "712101"
        ]
      },
      {
        "id": "paschim-bardhaman",
        "name": "Paschim Bardhaman (Asansol/Durgapur)",
        "center": [
          23.6889,
          86.9661
        ],
        "zoom": 12,
        "keywords": [
          "asansol",
          "durgapur",
          "raniganj",
          "713301"
        ]
      },
      {
        "id": "purba-bardhaman",
        "name": "Purba Bardhaman (Bardhaman)",
        "center": [
          23.2324,
          87.8615
        ],
        "zoom": 12,
        "keywords": [
          "bardhaman",
          "burdwan",
          "713101"
        ]
      },
      {
        "id": "darjeeling",
        "name": "Darjeeling",
        "center": [
          27.041,
          88.2663
        ],
        "zoom": 12,
        "keywords": [
          "darjeeling",
          "mall darjeeling",
          "ghoom",
          "734101"
        ]
      },
      {
        "id": "siliguri",
        "name": "Jalpaiguri (Siliguri)",
        "center": [
          26.7271,
          88.3953
        ],
        "zoom": 12,
        "keywords": [
          "siliguri",
          "jalpaiguri",
          "sevoke road",
          "734001"
        ]
      },
      {
        "id": "malda",
        "name": "Malda",
        "center": [
          25.0108,
          88.1411
        ],
        "zoom": 12,
        "keywords": [
          "malda",
          "english bazar",
          "732101"
        ]
      },
      {
        "id": "murshidabad",
        "name": "Murshidabad (Berhampore)",
        "center": [
          24.0988,
          88.268
        ],
        "zoom": 12,
        "keywords": [
          "berhampore",
          "murshidabad"
        ]
      },
      {
        "id": "nadia",
        "name": "Nadia (Kalyani)",
        "center": [
          23.4,
          88.5
        ],
        "zoom": 12,
        "keywords": [
          "kalyani",
          "nadia",
          "krishnanagar"
        ]
      }
    ]
  }
];

/**
 * Intelligent administrative territory detector for real grievances
 */
export function detectComplaintTerritory(complaint) {
  const textCorpus = [
    complaint.address || '',
    complaint.landmark || '',
    complaint.areaTitle || '',
    complaint.location?.address || '',
    complaint.location?.landmark || ''
  ].join(' ').toLowerCase();

  const lat = Number(complaint.latitude || complaint.location?.latitude || 0);
  const lng = Number(complaint.longitude || complaint.location?.longitude || 0);

  // 1. HIGHEST PRIORITY: Actual GPS Coordinates so map pins always match their assigned state/district
  if (lat && lng && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    let closestInBounds = null;
    let minInBoundsDist = Infinity;
    let closestAny = null;
    let minAnyDist = Infinity;

    for (const state of INDIAN_STATES) {
      const b = state.bounds;
      const inBounds =
        Array.isArray(b) &&
        b.length === 2 &&
        lat >= b[0][0] &&
        lat <= b[1][0] &&
        lng >= b[0][1] &&
        lng <= b[1][1];

      for (const dist of state.districts) {
        if (dist.center && dist.center[0] && dist.center[1]) {
          const d = Math.hypot(lat - dist.center[0], lng - dist.center[1]);
          if (inBounds && d < minInBoundsDist) {
            minInBoundsDist = d;
            closestInBounds = {
              stateId: state.id,
              stateName: state.name,
              districtId: dist.id,
              districtName: dist.name
            };
          }
          if (d < minAnyDist) {
            minAnyDist = d;
            closestAny = {
              stateId: state.id,
              stateName: state.name,
              districtId: dist.id,
              districtName: dist.name
            };
          }
        }
      }
    }

    if (closestInBounds) {
      return closestInBounds;
    }
    if (closestAny && minAnyDist < 1.5) {
      return closestAny;
    }
  }

  // 2. SECOND PRIORITY: District Keyword Text Matching across all Indian States & Districts (when GPS is missing/outside India)
  for (const state of INDIAN_STATES) {
    for (const dist of state.districts) {
      if (dist.keywords && dist.keywords.some((kw) => textCorpus.includes(kw))) {
        return {
          stateId: state.id,
          stateName: state.name,
          districtId: dist.id,
          districtName: dist.name
        };
      }
    }
  }

  // 3. THIRD PRIORITY: State Name Keyword Text Matching
  for (const state of INDIAN_STATES) {
    if (textCorpus.includes(state.name.toLowerCase()) || textCorpus.includes(state.id)) {
      for (const dist of state.districts) {
        if (textCorpus.includes(dist.name.toLowerCase()) || textCorpus.includes(dist.id)) {
          return {
            stateId: state.id,
            stateName: state.name,
            districtId: dist.id,
            districtName: dist.name
          };
        }
      }
      return {
        stateId: state.id,
        stateName: state.name,
        districtId: state.districts[0]?.id || 'all',
        districtName: state.districts[0]?.name || `${state.name} Urban`
      };
    }
  }

  // Fallback for Punjab region
  if (lat >= 29.5 && lat <= 32.5 && lng >= 73.8 && lng <= 76.9) {
    return {
      stateId: 'punjab',
      stateName: 'Punjab',
      districtId: 'kapurthala',
      districtName: 'Kapurthala (Phagwara)'
    };
  }

  // Fallback for Telangana region
  if (lat >= 15.8 && lat <= 19.9 && lng >= 77.2 && lng <= 81.8) {
    return {
      stateId: 'telangana',
      stateName: 'Telangana',
      districtId: 'hyderabad',
      districtName: 'Hyderabad'
    };
  }

  return {
    stateId: 'other',
    stateName: 'Other Territory',
    districtId: 'all',
    districtName: 'General Territory'
  };
}

// ── Realistic Administrative State Boundary Polygons ──
// High-fidelity polygon coordinates for highlighted state focus and border illumination
export const PUNJAB_BOUNDARY_POLYGON = [
  [30.75487, 76.83806],
  [30.77451, 76.84176],
  [30.7948, 76.85696],
  [30.80725, 76.8453],
  [30.83396, 76.84668],
  [30.84454, 76.82316],
  [30.84304, 76.81397],
  [30.8525, 76.81465],
  [30.87791, 76.78433],
  [30.92086, 76.76604],
  [30.9355, 76.73994],
  [30.94961, 76.73716],
  [30.9611, 76.72227],
  [30.95986, 76.71685],
  [30.96977, 76.70959],
  [30.96883, 76.67322],
  [30.98075, 76.66575],
  [30.99883, 76.62471],
  [31.02353, 76.62907],
  [31.02986, 76.617],
  [31.04588, 76.61096],
  [31.05503, 76.62262],
  [31.07823, 76.61803],
  [31.1081, 76.63859],
  [31.11637, 76.63607],
  [31.11618, 76.61697],
  [31.12226, 76.61337],
  [31.12379, 76.60201],
  [31.14823, 76.61239],
  [31.15316, 76.60179],
  [31.1733, 76.60904],
  [31.17851, 76.59998],
  [31.20912, 76.64539],
  [31.21786, 76.63454],
  [31.22273, 76.64177],
  [31.22656, 76.62775],
  [31.21169, 76.59319],
  [31.22285, 76.5886],
  [31.22675, 76.59523],
  [31.23965, 76.59837],
  [31.24789, 76.61214],
  [31.27426, 76.58772],
  [31.27029, 76.57512],
  [31.25282, 76.55999],
  [31.25282, 76.54918],
  [31.25896, 76.54358],
  [31.27881, 76.55127],
  [31.28249, 76.54289],
  [31.26111, 76.53931],
  [31.2582, 76.52377],
  [31.27111, 76.53052],
  [31.27723, 76.5274],
  [31.28026, 76.5213],
  [31.26694, 76.50387],
  [31.27054, 76.49732],
  [31.28599, 76.49724],
  [31.30825, 76.47953],
  [31.28574, 76.45928],
  [31.27904, 76.43967],
  [31.28763, 76.44096],
  [31.30146, 76.4638],
  [31.32687, 76.43173],
  [31.34905, 76.424],
  [31.35008, 76.41849],
  [31.38955, 76.39265],
  [31.39227, 76.40377],
  [31.39689, 76.4033],
  [31.40739, 76.39685],
  [31.40913, 76.38799],
  [31.41659, 76.38994],
  [31.43723, 76.37396],
  [31.40903, 76.37229],
  [31.40395, 76.36779],
  [31.39779, 76.34848],
  [31.4024, 76.34655],
  [31.39827, 76.34277],
  [31.40125, 76.33108],
  [31.37859, 76.3296],
  [31.37815, 76.34171],
  [31.35478, 76.34241],
  [31.34496, 76.35444],
  [31.34686, 76.34719],
  [31.34026, 76.33771],
  [31.34941, 76.33407],
  [31.34265, 76.30756],
  [31.32166, 76.32259],
  [31.30064, 76.27573],
  [31.31313, 76.26894],
  [31.29945, 76.21394],
  [31.30005, 76.19096],
  [31.30659, 76.17979],
  [31.34053, 76.17879],
  [31.34367, 76.159],
  [31.35904, 76.14685],
  [31.37962, 76.14773],
  [31.39631, 76.16854],
  [31.40971, 76.16861],
  [31.41476, 76.16013],
  [31.42127, 76.16254],
  [31.43054, 76.15669],
  [31.43394, 76.14573],
  [31.45195, 76.1331],
  [31.47109, 76.13066],
  [31.48307, 76.11702],
  [31.4976, 76.12081],
  [31.50987, 76.10653],
  [31.53646, 76.09849],
  [31.58551, 76.05596],
  [31.60565, 76.05515],
  [31.60335, 76.04609],
  [31.63218, 76.0177],
  [31.64892, 76.01841],
  [31.65337, 76.00891],
  [31.6876, 76.00008],
  [31.73862, 75.97262],
  [31.74379, 75.97512],
  [31.78116, 75.96018],
  [31.78332, 75.95308],
  [31.81545, 75.93665],
  [31.81305, 75.94746],
  [31.82384, 75.96733],
  [31.81304, 75.97853],
  [31.81227, 75.9865],
  [31.81798, 75.98646],
  [31.82852, 75.97119],
  [31.85489, 75.96116],
  [31.93107, 75.91552],
  [31.95018, 75.91037],
  [31.96895, 75.88298],
  [31.97386, 75.85694],
  [31.98221, 75.851],
  [31.98398, 75.82167],
  [31.99381, 75.79961],
  [32.00471, 75.77973],
  [32.03775, 75.75078],
  [32.03303, 75.72342],
  [32.05805, 75.69831],
  [32.06336, 75.67826],
  [32.07056, 75.67462],
  [32.07771, 75.65817],
  [32.06584, 75.6017],
  [32.06987, 75.59482],
  [32.09308, 75.60084],
  [32.09787, 75.62035],
  [32.10627, 75.62651],
  [32.11823, 75.62548],
  [32.13687, 75.66127],
  [32.15877, 75.67306],
  [32.16238, 75.66388],
  [32.1776, 75.6672],
  [32.1774, 75.65888],
  [32.1829, 75.65677],
  [32.19304, 75.6619],
  [32.1973, 75.65501],
  [32.19265, 75.63744],
  [32.18716, 75.63713],
  [32.19032, 75.62421],
  [32.21551, 75.62648],
  [32.2219, 75.63877],
  [32.23144, 75.63662],
  [32.23671, 75.61786],
  [32.25202, 75.63849],
  [32.25344, 75.66534],
  [32.28869, 75.77055],
  [32.30909, 75.7815],
  [32.32463, 75.7978],
  [32.33038, 75.81521],
  [32.34111, 75.8079],
  [32.34855, 75.81121],
  [32.35584, 75.84415],
  [32.37385, 75.84737],
  [32.39554, 75.87348],
  [32.39338, 75.93474],
  [32.39742, 75.93647],
  [32.41443, 75.91799],
  [32.42913, 75.92059],
  [32.43648, 75.90789],
  [32.45275, 75.90175],
  [32.48391, 75.85757],
  [32.50913, 75.84378],
  [32.51179, 75.83436],
  [32.4923, 75.82055],
  [32.48537, 75.80089],
  [32.46502, 75.77679],
  [32.45269, 75.72852],
  [32.43895, 75.72959],
  [32.43204, 75.74374],
  [32.43251, 75.72843],
  [32.42294, 75.73191],
  [32.40546, 75.72249],
  [32.41104, 75.71138],
  [32.39051, 75.68699],
  [32.39362, 75.67405],
  [32.37949, 75.63108],
  [32.37768, 75.59667],
  [32.35713, 75.55978],
  [32.33623, 75.53948],
  [32.326, 75.53709],
  [32.32188, 75.54218],
  [32.30786, 75.54286],
  [32.27765, 75.53343],
  [32.27701, 75.52093],
  [32.28375, 75.50931],
  [32.29166, 75.50341],
  [32.30794, 75.5121],
  [32.32044, 75.4821],
  [32.3242, 75.48577],
  [32.33433, 75.48016],
  [32.34104, 75.49464],
  [32.34599, 75.48914],
  [32.33897, 75.46856],
  [32.32556, 75.46753],
  [32.32647, 75.4483],
  [32.31594, 75.43102],
  [32.32894, 75.41076],
  [32.32756, 75.39385],
  [32.33784, 75.37517],
  [32.33347, 75.36334],
  [32.34609, 75.34141],
  [32.33811, 75.34134],
  [32.32693, 75.33166],
  [32.32196, 75.33728],
  [32.31358, 75.33023],
  [32.31135, 75.33466],
  [32.29736, 75.32101],
  [32.29006, 75.35022],
  [32.27898, 75.34381],
  [32.27973, 75.37178],
  [32.26897, 75.38147],
  [32.25818, 75.37045],
  [32.22604, 75.3725],
  [32.2182, 75.3577],
  [32.21967, 75.33135],
  [32.20817, 75.31627],
  [32.20426, 75.32016],
  [32.19478, 75.31025],
  [32.18767, 75.3184],
  [32.18104, 75.31624],
  [32.17973, 75.32237],
  [32.16919, 75.30673],
  [32.15354, 75.2994],
  [32.1518, 75.28538],
  [32.1371, 75.27732],
  [32.13203, 75.28336],
  [32.11815, 75.27931],
  [32.11223, 75.26272],
  [32.10749, 75.26632],
  [32.10163, 75.26115],
  [32.10091, 75.24777],
  [32.09109, 75.24021],
  [32.09158, 75.23134],
  [32.10353, 75.23542],
  [32.10675, 75.22692],
  [32.09821, 75.22367],
  [32.10339, 75.21771],
  [32.12121, 75.21561],
  [32.12015, 75.20256],
  [32.10262, 75.20573],
  [32.09669, 75.20406],
  [32.09863, 75.19788],
  [32.08284, 75.19827],
  [32.07641, 75.17918],
  [32.06771, 75.17415],
  [32.08186, 75.15758],
  [32.0815, 75.12279],
  [32.07547, 75.12075],
  [32.06972, 75.10661],
  [32.05867, 75.10482],
  [32.07186, 75.09104],
  [32.06588, 75.0915],
  [32.06009, 75.0839],
  [32.05979, 75.07293],
  [32.06721, 75.0686],
  [32.05534, 75.06195],
  [32.0527, 75.05056],
  [32.04264, 75.04064],
  [32.0507, 75.03389],
  [32.04864, 75.0215],
  [32.03574, 75.01228],
  [32.0436, 75.00286],
  [32.04257, 74.97169],
  [32.04721, 74.97794],
  [32.05349, 74.97386],
  [32.06559, 74.93393],
  [32.06633, 74.92468],
  [32.05033, 74.90465],
  [32.05384, 74.87935],
  [32.04186, 74.86875],
  [32.03188, 74.87995],
  [32.02202, 74.8688],
  [32.03044, 74.86539],
  [32.02325, 74.86553],
  [32.02045, 74.84833],
  [32.01347, 74.85315],
  [31.99919, 74.82885],
  [31.98085, 74.83119],
  [31.95866, 74.81894],
  [31.96303, 74.80588],
  [31.94765, 74.76848],
  [31.95583, 74.75534],
  [31.94382, 74.75614],
  [31.94146, 74.71965],
  [31.93216, 74.71389],
  [31.92383, 74.71898],
  [31.92625, 74.67707],
  [31.91863, 74.67418],
  [31.9226, 74.66663],
  [31.90182, 74.65771],
  [31.90225, 74.65104],
  [31.88403, 74.6366],
  [31.88996, 74.60777],
  [31.86852, 74.60656],
  [31.86805, 74.59785],
  [31.84864, 74.59063],
  [31.85191, 74.58339],
  [31.83904, 74.57209],
  [31.81606, 74.57309],
  [31.80478, 74.55782],
  [31.79638, 74.56714],
  [31.79137, 74.55555],
  [31.77905, 74.55129],
  [31.76685, 74.55484],
  [31.76313, 74.56166],
  [31.75788, 74.55937],
  [31.74936, 74.54725],
  [31.74029, 74.50385],
  [31.72844, 74.50292],
  [31.72374, 74.49079],
  [31.71506, 74.48655],
  [31.70939, 74.4992],
  [31.69564, 74.50193],
  [31.6776, 74.53502],
  [31.66641, 74.52877],
  [31.65994, 74.54024],
  [31.65322, 74.53742],
  [31.64551, 74.54657],
  [31.60792, 74.55542],
  [31.60394, 74.57536],
  [31.5741, 74.59205],
  [31.56904, 74.61582],
  [31.5624, 74.60665],
  [31.55156, 74.61869],
  [31.5511, 74.61435],
  [31.52725, 74.61278],
  [31.52078, 74.58412],
  [31.5111, 74.58017],
  [31.50675, 74.58403],
  [31.50699, 74.58006],
  [31.5042, 74.58721],
  [31.49888, 74.5812],
  [31.5009, 74.57528],
  [31.49609, 74.58735],
  [31.49612, 74.59355],
  [31.50154, 74.59475],
  [31.4998, 74.60973],
  [31.48203, 74.6222],
  [31.48479, 74.6366],
  [31.48416, 74.62953],
  [31.47691, 74.62769],
  [31.47773, 74.63627],
  [31.45724, 74.65215],
  [31.44421, 74.63855],
  [31.42592, 74.65459],
  [31.41615, 74.64347],
  [31.43019, 74.62231],
  [31.4199, 74.61926],
  [31.42367, 74.60888],
  [31.41996, 74.60114],
  [31.39769, 74.58697],
  [31.37907, 74.58341],
  [31.36442, 74.55165],
  [31.33488, 74.54869],
  [31.33024, 74.53674],
  [31.31348, 74.53478],
  [31.31246, 74.52632],
  [31.30376, 74.54201],
  [31.27212, 74.52103],
  [31.24973, 74.53267],
  [31.22845, 74.5171],
  [31.2119, 74.526],
  [31.18421, 74.5195],
  [31.1811, 74.5106],
  [31.15116, 74.51519],
  [31.13201, 74.51028],
  [31.12209, 74.5484],
  [31.08835, 74.55054],
  [31.08266, 74.56049],
  [31.08135, 74.57127],
  [31.08762, 74.58872],
  [31.09247, 74.58906],
  [31.08799, 74.60072],
  [31.09305, 74.59929],
  [31.09761, 74.60957],
  [31.11172, 74.60989],
  [31.12732, 74.5965],
  [31.13373, 74.60323],
  [31.13274, 74.63084],
  [31.11819, 74.63636],
  [31.13408, 74.65911],
  [31.12445, 74.66643],
  [31.12802, 74.68909],
  [31.09169, 74.70237],
  [31.08145, 74.69069],
  [31.07426, 74.69565],
  [31.05208, 74.66651],
  [31.04476, 74.61307],
  [31.03764, 74.59689],
  [31.04997, 74.59032],
  [31.05481, 74.56816],
  [31.03738, 74.55879],
  [31.03249, 74.54796],
  [31.01724, 74.54246],
  [31.00876, 74.53964],
  [30.99243, 74.54638],
  [30.97945, 74.51615],
  [30.96489, 74.50413],
  [30.96436, 74.49799],
  [30.97443, 74.49187],
  [30.97068, 74.48138],
  [30.97423, 74.4798],
  [30.96423, 74.45693],
  [30.95676, 74.46636],
  [30.95173, 74.44198],
  [30.94207, 74.43947],
  [30.94032, 74.41639],
  [30.92962, 74.41374],
  [30.93112, 74.42876],
  [30.92077, 74.42354],
  [30.92346, 74.41031],
  [30.91584, 74.42443],
  [30.90777, 74.42277],
  [30.9094, 74.3973],
  [30.89533, 74.38302],
  [30.89294, 74.36589],
  [30.87366, 74.36091],
  [30.86037, 74.38219],
  [30.85732, 74.36459],
  [30.85182, 74.3685],
  [30.8472, 74.36338],
  [30.85495, 74.34822],
  [30.84656, 74.32039],
  [30.82734, 74.31976],
  [30.79446, 74.29476],
  [30.78921, 74.30679],
  [30.77936, 74.3018],
  [30.77446, 74.26089],
  [30.74415, 74.27432],
  [30.73502, 74.2862],
  [30.73084, 74.28144],
  [30.73719, 74.2748],
  [30.73435, 74.26839],
  [30.7231, 74.2609],
  [30.7245, 74.23257],
  [30.69349, 74.21915],
  [30.66515, 74.1934],
  [30.64837, 74.16316],
  [30.6316, 74.14907],
  [30.62738, 74.13774],
  [30.63473, 74.12738],
  [30.60784, 74.11792],
  [30.61919, 74.105],
  [30.61141, 74.09592],
  [30.61094, 74.10188],
  [30.60319, 74.1013],
  [30.60112, 74.09522],
  [30.57913, 74.10192],
  [30.55459, 74.07346],
  [30.54826, 74.07988],
  [30.54936, 74.09087],
  [30.52287, 74.07228],
  [30.51862, 74.05733],
  [30.53715, 74.05007],
  [30.54256, 74.03922],
  [30.53169, 74.038],
  [30.52689, 74.03101],
  [30.53362, 74.01189],
  [30.52106, 74.01093],
  [30.51414, 74.01995],
  [30.51421, 73.99273],
  [30.50397, 73.98197],
  [30.48478, 73.96366],
  [30.47521, 73.96975],
  [30.45644, 73.96413],
  [30.46004, 73.95013],
  [30.48387, 73.94771],
  [30.49015, 73.93459],
  [30.46584, 73.92798],
  [30.44497, 73.93729],
  [30.43891, 73.92645],
  [30.43701, 73.94969],
  [30.44389, 73.97375],
  [30.42422, 73.96435],
  [30.41728, 73.94924],
  [30.40183, 73.93631],
  [30.39756, 73.92157],
  [30.38254, 73.91394],
  [30.36702, 73.88406],
  [30.35977, 73.87985],
  [30.34909, 73.90259],
  [30.3201, 73.93092],
  [30.27605, 73.95648],
  [30.19813, 73.97259],
  [30.14368, 73.96799],
  [30.12002, 73.97512],
  [30.10402, 73.95216],
  [30.06854, 73.92987],
  [30.05003, 73.90402],
  [30.01207, 73.88626],
  [29.99609, 73.88624],
  [29.98126, 73.89574],
  [29.97383, 73.89468],
  [29.94279, 74.52715],
  [29.9492, 74.53174],
  [29.92709, 74.55897],
  [29.92435, 74.58244],
  [29.91227, 74.59669],
  [29.90435, 74.64684],
  [29.90557, 74.65418],
  [29.91142, 74.64669],
  [29.92648, 74.6516],
  [29.94334, 74.68203],
  [29.96685, 74.69361],
  [29.9769, 74.70664],
  [29.97058, 74.70666],
  [29.96147, 74.73139],
  [29.9684, 74.74027],
  [29.97196, 74.77944],
  [29.99234, 74.81243],
  [29.98574, 74.8243],
  [29.9772, 74.82631],
  [29.97093, 74.82101],
  [29.97112, 74.83845],
  [29.95637, 74.85537],
  [29.95751, 74.87573],
  [29.96713, 74.88797],
  [29.95219, 74.90324],
  [29.93942, 74.89728],
  [29.95026, 74.92673],
  [29.90681, 74.9482],
  [29.89416, 74.97876],
  [29.8884, 74.9771],
  [29.86769, 74.99091],
  [29.86627, 75.0225],
  [29.87982, 75.03288],
  [29.88509, 75.04694],
  [29.8781, 75.05609],
  [29.87706, 75.06995],
  [29.9172, 75.08876],
  [29.90411, 75.10926],
  [29.87867, 75.1147],
  [29.85863, 75.08972],
  [29.83196, 75.11886],
  [29.82156, 75.10151],
  [29.80679, 75.10072],
  [29.80271, 75.11822],
  [29.8073, 75.13508],
  [29.78559, 75.14051],
  [29.7769, 75.15546],
  [29.78519, 75.16688],
  [29.80134, 75.15906],
  [29.8241, 75.16404],
  [29.84125, 75.19146],
  [29.83242, 75.21065],
  [29.824, 75.21399],
  [29.79317, 75.20853],
  [29.78772, 75.21626],
  [29.78915, 75.22628],
  [29.7799, 75.22472],
  [29.75465, 75.24158],
  [29.73997, 75.23815],
  [29.72889, 75.22632],
  [29.73882, 75.21031],
  [29.72649, 75.20061],
  [29.70326, 75.19777],
  [29.70155, 75.20757],
  [29.68752, 75.20677],
  [29.68001, 75.19878],
  [29.68135, 75.18811],
  [29.67334, 75.18391],
  [29.67019, 75.16753],
  [29.65561, 75.17463],
  [29.6518, 75.18759],
  [29.62841, 75.18304],
  [29.61933, 75.19682],
  [29.62191, 75.20673],
  [29.60308, 75.23535],
  [29.58029, 75.2217],
  [29.5748, 75.23193],
  [29.55886, 75.23838],
  [29.54208, 75.23534],
  [29.54999, 75.27324],
  [29.55398, 75.28035],
  [29.56147, 75.28113],
  [29.56085, 75.30944],
  [29.58016, 75.31127],
  [29.58743, 75.31991],
  [29.60782, 75.28966],
  [29.62505, 75.29571],
  [29.63063, 75.31656],
  [29.67349, 75.33373],
  [29.67526, 75.34103],
  [29.66261, 75.36014],
  [29.69602, 75.3457],
  [29.69977, 75.35857],
  [29.70552, 75.35905],
  [29.70448, 75.37078],
  [29.71328, 75.37297],
  [29.7133, 75.39224],
  [29.72989, 75.38816],
  [29.73947, 75.39642],
  [29.73901, 75.40475],
  [29.76127, 75.40628],
  [29.7751, 75.42139],
  [29.77087, 75.42745],
  [29.78005, 75.43834],
  [29.78202, 75.45395],
  [29.79477, 75.45815],
  [29.80186, 75.45284],
  [29.80753, 75.45951],
  [29.7779, 75.50274],
  [29.77583, 75.51858],
  [29.75842, 75.52301],
  [29.77335, 75.53793],
  [29.77024, 75.56209],
  [29.7433, 75.57215],
  [29.73945, 75.58004],
  [29.75196, 75.60524],
  [29.74426, 75.61669],
  [29.74993, 75.62977],
  [29.7723, 75.63515],
  [29.7751, 75.64243],
  [29.77659, 75.67715],
  [29.75593, 75.69132],
  [29.7532, 75.70641],
  [29.76363, 75.70464],
  [29.77407, 75.71235],
  [29.80186, 75.71414],
  [29.81356, 75.72064],
  [29.81405, 75.73778],
  [29.80502, 75.75615],
  [29.82237, 75.7788],
  [29.81112, 75.78876],
  [29.80419, 75.81579],
  [29.81532, 75.82593],
  [29.81449, 75.8348],
  [29.79427, 75.83698],
  [29.77806, 75.85289],
  [29.77272, 75.85139],
  [29.76656, 75.86671],
  [29.74933, 75.87022],
  [29.74627, 75.89881],
  [29.75404, 75.9063],
  [29.74287, 75.91515],
  [29.73069, 75.93867],
  [29.72713, 75.98439],
  [29.73928, 75.99487],
  [29.74317, 76.0167],
  [29.75618, 76.02607],
  [29.74641, 76.03238],
  [29.74273, 76.04344],
  [29.76538, 76.05679],
  [29.78119, 76.08262],
  [29.80076, 76.08497],
  [29.81064, 76.09806],
  [29.81185, 76.10506],
  [29.8009, 76.11998],
  [29.79094, 76.12392],
  [29.81911, 76.14546],
  [29.81794, 76.17372],
  [29.82276, 76.18485],
  [29.84479, 76.19779],
  [29.83788, 76.22053],
  [29.84876, 76.22221],
  [29.85244, 76.24379],
  [29.87599, 76.24673],
  [29.88566, 76.22938],
  [29.88407, 76.21737],
  [29.89134, 76.21081],
  [29.8858, 76.20953],
  [29.88566, 76.19343],
  [29.89248, 76.18563],
  [29.92066, 76.18778],
  [29.92631, 76.17195],
  [29.94527, 76.1799],
  [29.95201, 76.1938],
  [29.96218, 76.19301],
  [29.97433, 76.20573],
  [29.98709, 76.20186],
  [29.98819, 76.21071],
  [29.99348, 76.2065],
  [29.99548, 76.21145],
  [30.00515, 76.20995],
  [30.00884, 76.22625],
  [30.01597, 76.23287],
  [30.02272, 76.21319],
  [30.03169, 76.21368],
  [30.03693, 76.2225],
  [30.05936, 76.22626],
  [30.08896, 76.25346],
  [30.10545, 76.23815],
  [30.11008, 76.21672],
  [30.1155, 76.2204],
  [30.12417, 76.21658],
  [30.12708, 76.22465],
  [30.14459, 76.20718],
  [30.15659, 76.20763],
  [30.15596, 76.21444],
  [30.14781, 76.21842],
  [30.145, 76.23457],
  [30.14009, 76.23224],
  [30.12917, 76.24273],
  [30.12606, 76.25567],
  [30.12161, 76.25366],
  [30.10621, 76.28531],
  [30.11444, 76.29657],
  [30.0951, 76.32174],
  [30.10086, 76.34413],
  [30.12021, 76.3602],
  [30.12637, 76.34203],
  [30.13821, 76.33348],
  [30.14687, 76.35047],
  [30.12422, 76.36692],
  [30.12016, 76.36218],
  [30.11328, 76.38885],
  [30.11671, 76.40004],
  [30.13506, 76.39115],
  [30.14508, 76.41007],
  [30.17063, 76.38715],
  [30.19038, 76.40639],
  [30.19228, 76.42271],
  [30.18315, 76.4343],
  [30.17802, 76.43037],
  [30.16588, 76.44056],
  [30.15059, 76.42856],
  [30.14371, 76.43974],
  [30.13147, 76.4405],
  [30.12949, 76.45996],
  [30.11546, 76.4563],
  [30.10106, 76.46252],
  [30.09387, 76.50449],
  [30.08365, 76.51387],
  [30.07202, 76.51185],
  [30.07847, 76.52984],
  [30.07587, 76.54622],
  [30.08257, 76.55637],
  [30.09342, 76.56052],
  [30.10062, 76.57525],
  [30.11065, 76.55572],
  [30.10819, 76.5395],
  [30.12129, 76.54878],
  [30.12492, 76.54557],
  [30.12493, 76.55543],
  [30.11998, 76.5536],
  [30.11014, 76.5763],
  [30.11254, 76.59933],
  [30.14022, 76.62347],
  [30.14968, 76.64223],
  [30.16696, 76.63327],
  [30.1676, 76.62243],
  [30.18392, 76.6003],
  [30.20448, 76.61416],
  [30.18884, 76.64502],
  [30.17945, 76.62873],
  [30.16863, 76.6359],
  [30.17595, 76.65077],
  [30.18525, 76.65608],
  [30.19105, 76.64978],
  [30.20109, 76.65331],
  [30.20905, 76.61576],
  [30.22409, 76.62737],
  [30.23741, 76.59622],
  [30.2492, 76.60364],
  [30.25571, 76.59609],
  [30.25346, 76.59064],
  [30.24604, 76.59185],
  [30.22576, 76.56265],
  [30.22249, 76.54804],
  [30.22524, 76.54555],
  [30.22676, 76.55557],
  [30.24153, 76.56197],
  [30.26248, 76.55665],
  [30.26192, 76.57512],
  [30.27027, 76.58379],
  [30.26178, 76.5929],
  [30.27036, 76.60111],
  [30.26794, 76.60868],
  [30.27255, 76.61439],
  [30.26459, 76.62341],
  [30.28964, 76.6354],
  [30.28443, 76.63884],
  [30.31151, 76.67049],
  [30.3113, 76.68188],
  [30.32732, 76.68857],
  [30.32162, 76.69561],
  [30.3281, 76.70002],
  [30.32584, 76.711],
  [30.33606, 76.71636],
  [30.33329, 76.72227],
  [30.33887, 76.72973],
  [30.34837, 76.7326],
  [30.34958, 76.74607],
  [30.36788, 76.74539],
  [30.37046, 76.73753],
  [30.36189, 76.72569],
  [30.36338, 76.71989],
  [30.37971, 76.73122],
  [30.37881, 76.71947],
  [30.39025, 76.71282],
  [30.40249, 76.71453],
  [30.40041, 76.7282],
  [30.40839, 76.73797],
  [30.41913, 76.73502],
  [30.42626, 76.74103],
  [30.43081, 76.76876],
  [30.44127, 76.77723],
  [30.43351, 76.78757],
  [30.42483, 76.77732],
  [30.41502, 76.7896],
  [30.41871, 76.79511],
  [30.41255, 76.80389],
  [30.41641, 76.8111],
  [30.4116, 76.82336],
  [30.43813, 76.84677],
  [30.4177, 76.8561],
  [30.4087, 76.88334],
  [30.39385, 76.88084],
  [30.38215, 76.89794],
  [30.36948, 76.89027],
  [30.35972, 76.89653],
  [30.36525, 76.91555],
  [30.38471, 76.93585],
  [30.39478, 76.93942],
  [30.4005, 76.93189],
  [30.39991, 76.91118],
  [30.40649, 76.91798],
  [30.4192, 76.9112],
  [30.42509, 76.91471],
  [30.42946, 76.90974],
  [30.4258, 76.89862],
  [30.43582, 76.90653],
  [30.43422, 76.89735],
  [30.42733, 76.8949],
  [30.42967, 76.88641],
  [30.4658, 76.91226],
  [30.48114, 76.89694],
  [30.48885, 76.89894],
  [30.49433, 76.91076],
  [30.4895, 76.9189],
  [30.50092, 76.93112],
  [30.52224, 76.932],
  [30.52576, 76.91558],
  [30.534, 76.91247],
  [30.53817, 76.89605],
  [30.54988, 76.88648],
  [30.543, 76.90492],
  [30.55372, 76.91614],
  [30.55916, 76.91752],
  [30.56478, 76.90892],
  [30.58521, 76.91978],
  [30.59193, 76.90963],
  [30.59329, 76.9202],
  [30.61012, 76.92599],
  [30.61146, 76.91349],
  [30.6262, 76.91005],
  [30.62897, 76.89553],
  [30.63588, 76.89644],
  [30.64533, 76.8851],
  [30.64218, 76.87119],
  [30.68056, 76.87642],
  [30.65725, 76.853],
  [30.65671, 76.84684],
  [30.66869, 76.84577],
  [30.66317, 76.83254],
  [30.68219, 76.8273],
  [30.66737, 76.80857],
  [30.66771, 76.79632],
  [30.67564, 76.78995],
  [30.6704, 76.77659],
  [30.68642, 76.764],
  [30.68454, 76.75241],
  [30.69555, 76.74714],
  [30.69291, 76.73929],
  [30.7058, 76.73908],
  [30.70688, 76.73],
  [30.72361, 76.73107],
  [30.74098, 76.71416],
  [30.74297, 76.70515],
  [30.75608, 76.70517],
  [30.76166, 76.71166],
  [30.7697, 76.74394],
  [30.78429, 76.75168],
  [30.79527, 76.77148],
  [30.78923, 76.78275],
  [30.77958, 76.787],
  [30.778, 76.77929],
  [30.77079, 76.78264],
  [30.76752, 76.79133],
  [30.78019, 76.81317],
  [30.77294, 76.81912],
  [30.76527, 76.80502],
  [30.75298, 76.81501],
  [30.76352, 76.82648],
  [30.75487, 76.83806]
];

export const DELHI_BOUNDARY_POLYGON = [
  [28.85787, 77.20984],
  [28.85835, 77.17538],
  [28.83672, 77.15773],
  [28.83831, 77.14381],
  [28.85367, 77.14529],
  [28.86209, 77.1403],
  [28.85834, 77.12091],
  [28.8701, 77.1098],
  [28.87546, 77.08754],
  [28.88381, 77.0824],
  [28.86754, 77.07459],
  [28.86778, 77.0578],
  [28.83183, 77.04],
  [28.83939, 77.02332],
  [28.83955, 76.99479],
  [28.82146, 76.98018],
  [28.82806, 76.96712],
  [28.81492, 76.96174],
  [28.8183, 76.9508],
  [28.79846, 76.94214],
  [28.79094, 76.95382],
  [28.7771, 76.94979],
  [28.76738, 76.95587],
  [28.75406, 76.94459],
  [28.74297, 76.95858],
  [28.73275, 76.96001],
  [28.7128, 76.94823],
  [28.69961, 76.96779],
  [28.6673, 76.95342],
  [28.66752, 76.93501],
  [28.64992, 76.92502],
  [28.63303, 76.94515],
  [28.62824, 76.94373],
  [28.61831, 76.93453],
  [28.63147, 76.92015],
  [28.63231, 76.91423],
  [28.62378, 76.90625],
  [28.63162, 76.88778],
  [28.58576, 76.86427],
  [28.58247, 76.83956],
  [28.54954, 76.84654],
  [28.54333, 76.86473],
  [28.5244, 76.877],
  [28.52057, 76.88711],
  [28.50475, 76.87961],
  [28.50075, 76.88392],
  [28.51374, 76.90798],
  [28.50703, 76.92059],
  [28.51041, 76.92749],
  [28.50404, 76.94878],
  [28.52132, 76.97809],
  [28.51351, 76.99038],
  [28.51975, 76.99655],
  [28.51467, 77.01026],
  [28.52094, 77.01703],
  [28.53207, 77.00047],
  [28.54135, 77.00663],
  [28.51231, 77.05995],
  [28.51214, 77.06733],
  [28.52025, 77.07224],
  [28.51381, 77.09468],
  [28.50484, 77.09805],
  [28.49628, 77.12069],
  [28.47134, 77.11089],
  [28.45852, 77.12185],
  [28.44538, 77.12381],
  [28.42896, 77.16226],
  [28.41431, 77.16516],
  [28.40469, 77.1744],
  [28.41045, 77.18437],
  [28.40974, 77.21661],
  [28.4242, 77.2493],
  [28.43292, 77.25264],
  [28.43294, 77.24883],
  [28.45272, 77.24656],
  [28.45793, 77.23291],
  [28.47883, 77.2433],
  [28.49656, 77.29026],
  [28.48362, 77.3141],
  [28.49012, 77.32683],
  [28.52057, 77.34736],
  [28.52503, 77.33454],
  [28.55246, 77.30378],
  [28.566, 77.29708],
  [28.58017, 77.29836],
  [28.59662, 77.31339],
  [28.60184, 77.33675],
  [28.60891, 77.3424],
  [28.622, 77.34255],
  [28.64124, 77.31625],
  [28.67674, 77.32359],
  [28.68199, 77.33291],
  [28.69861, 77.32326],
  [28.71313, 77.33107],
  [28.71329, 77.30622],
  [28.70447, 77.29677],
  [28.70618, 77.2915],
  [28.71456, 77.28623],
  [28.72241, 77.29075],
  [28.73548, 77.27643],
  [28.73419, 77.26081],
  [28.73977, 77.25518],
  [28.75623, 77.25636],
  [28.76094, 77.23555],
  [28.77076, 77.23587],
  [28.77742, 77.22185],
  [28.78375, 77.23413],
  [28.78555, 77.21332],
  [28.7932, 77.20261],
  [28.81237, 77.20147],
  [28.80827, 77.21895],
  [28.82535, 77.22438],
  [28.85137, 77.21731],
  [28.85787, 77.20984]
];

export const TELANGANA_BOUNDARY_POLYGON = [
  [15.92681, 77.51347],
  [15.91849, 77.58085],
  [15.91193, 77.59335],
  [15.91795, 77.61143],
  [15.89607, 77.63652],
  [15.88551, 77.65924],
  [15.88333, 77.69279],
  [15.89583, 77.72414],
  [15.88612, 77.74409],
  [15.88616, 77.76691],
  [15.87619, 77.7824],
  [15.87415, 77.80356],
  [15.88511, 77.83877],
  [15.88373, 77.85855],
  [15.90524, 77.87826],
  [15.9061, 77.88802],
  [15.88352, 77.937],
  [15.88336, 77.97537],
  [15.86177, 78.0089],
  [15.90737, 78.03193],
  [15.90416, 78.04498],
  [15.87492, 78.04686],
  [15.87467, 78.05624],
  [15.86635, 78.05587],
  [15.86177, 78.07156],
  [15.85039, 78.07139],
  [15.84508, 78.08492],
  [15.84095, 78.08359],
  [15.83628, 78.13404],
  [15.85072, 78.13011],
  [15.85473, 78.13557],
  [15.8581, 78.17538],
  [15.87679, 78.17671],
  [15.89229, 78.18997],
  [15.90196, 78.17947],
  [15.90984, 78.18447],
  [15.92402, 78.23217],
  [15.93525, 78.25165],
  [15.97683, 78.2513],
  [15.99559, 78.25986],
  [16.01287, 78.25554],
  [16.02584, 78.2609],
  [16.01153, 78.3123],
  [16.01713, 78.32196],
  [16.03676, 78.32659],
  [16.0475, 78.34776],
  [16.04681, 78.36545],
  [16.06463, 78.38442],
  [16.06615, 78.39766],
  [16.07483, 78.40793],
  [16.06852, 78.4748],
  [16.04283, 78.55179],
  [16.06346, 78.58697],
  [16.08395, 78.60166],
  [16.08766, 78.62727],
  [16.07883, 78.65025],
  [16.07202, 78.65045],
  [16.03482, 78.68122],
  [16.02015, 78.7236],
  [16.00818, 78.73553],
  [16.02118, 78.78551],
  [16.04833, 78.81943],
  [16.07817, 78.84032],
  [16.0964, 78.84234],
  [16.14451, 78.83388],
  [16.14889, 78.85251],
  [16.144, 78.87218],
  [16.08522, 78.88908],
  [16.08561, 78.89563],
  [16.10435, 78.92205],
  [16.13581, 78.92431],
  [16.17461, 78.90473],
  [16.18362, 78.90543],
  [16.2091, 78.9603],
  [16.21075, 78.98574],
  [16.24025, 79.00953],
  [16.23871, 79.04804],
  [16.22711, 79.07214],
  [16.23015, 79.08413],
  [16.22286, 79.1016],
  [16.23197, 79.11975],
  [16.20932, 79.15697],
  [16.22744, 79.21657],
  [16.28252, 79.2304],
  [16.33387, 79.23432],
  [16.35826, 79.21022],
  [16.44742, 79.21159],
  [16.45923, 79.23338],
  [16.47759, 79.21709],
  [16.48794, 79.21485],
  [16.51437, 79.22091],
  [16.5248, 79.22858],
  [16.53184, 79.24479],
  [16.56585, 79.25686],
  [16.56161, 79.29104],
  [16.57418, 79.30826],
  [16.58267, 79.34013],
  [16.58028, 79.41866],
  [16.59078, 79.43307],
  [16.61295, 79.43916],
  [16.61975, 79.44719],
  [16.62313, 79.48335],
  [16.63595, 79.50386],
  [16.63228, 79.54211],
  [16.64982, 79.57565],
  [16.67326, 79.59894],
  [16.66046, 79.63311],
  [16.68669, 79.6622],
  [16.69441, 79.68156],
  [16.69031, 79.72291],
  [16.71912, 79.74463],
  [16.73081, 79.77401],
  [16.72554, 79.79253],
  [16.71072, 79.79889],
  [16.69191, 79.81728],
  [16.70588, 79.85108],
  [16.69734, 79.87754],
  [16.68739, 79.88553],
  [16.65015, 79.89374],
  [16.63396, 79.91012],
  [16.63161, 79.93416],
  [16.63594, 79.94977],
  [16.64357, 79.96308],
  [16.66538, 79.97939],
  [16.70213, 79.99742],
  [16.71445, 80.03005],
  [16.74469, 80.05497],
  [16.76548, 80.05387],
  [16.80173, 80.07061],
  [16.81723, 80.07327],
  [16.83327, 80.04819],
  [16.85338, 80.04686],
  [16.85427, 80.01705],
  [16.86525, 79.99877],
  [16.91501, 80.0174],
  [16.91812, 80.04042],
  [16.93646, 80.0506],
  [16.94947, 80.04823],
  [16.96408, 80.05744],
  [16.97146, 80.05546],
  [16.96836, 80.09157],
  [16.99069, 80.09517],
  [16.99063, 80.14025],
  [17.00698, 80.15337],
  [17.00563, 80.16777],
  [17.01687, 80.17018],
  [17.02, 80.1873],
  [17.04407, 80.19646],
  [17.03833, 80.2041],
  [17.01707, 80.20207],
  [17.01032, 80.21144],
  [17.00788, 80.22288],
  [17.01536, 80.22617],
  [17.00219, 80.24041],
  [16.99728, 80.26489],
  [17.00771, 80.28267],
  [16.99638, 80.2936],
  [16.98112, 80.29028],
  [16.97384, 80.3066],
  [16.95374, 80.30502],
  [16.94848, 80.31648],
  [16.9167, 80.3116],
  [16.90647, 80.32381],
  [16.87967, 80.32171],
  [16.87441, 80.34402],
  [16.85975, 80.3409],
  [16.85244, 80.37407],
  [16.83954, 80.3734],
  [16.84112, 80.37962],
  [16.82828, 80.3737],
  [16.8175, 80.38044],
  [16.8163, 80.38602],
  [16.82495, 80.38607],
  [16.83209, 80.40422],
  [16.84827, 80.4078],
  [16.85189, 80.37858],
  [16.86536, 80.38316],
  [16.84984, 80.42772],
  [16.83816, 80.4286],
  [16.82002, 80.46425],
  [16.7955, 80.46446],
  [16.79116, 80.4863],
  [16.77874, 80.5044],
  [16.77506, 80.55159],
  [16.76806, 80.57025],
  [16.79225, 80.59711],
  [16.79359, 80.61297],
  [16.80286, 80.5944],
  [16.83289, 80.56285],
  [16.84857, 80.57015],
  [16.86944, 80.56831],
  [16.879, 80.57756],
  [16.88467, 80.59592],
  [16.89894, 80.59483],
  [16.90423, 80.58713],
  [16.91864, 80.60195],
  [16.94137, 80.57349],
  [16.96146, 80.5347],
  [16.94793, 80.52611],
  [16.95638, 80.49924],
  [16.92747, 80.49345],
  [16.95481, 80.44967],
  [16.97611, 80.36341],
  [17.00931, 80.38786],
  [17.01584, 80.40704],
  [17.02566, 80.40741],
  [17.03577, 80.39577],
  [17.05265, 80.3985],
  [17.06797, 80.38574],
  [17.09154, 80.40904],
  [17.09235, 80.41897],
  [17.07366, 80.41705],
  [17.03763, 80.43864],
  [17.03007, 80.46487],
  [17.05041, 80.47138],
  [17.05101, 80.49094],
  [17.06851, 80.5054],
  [17.08695, 80.51009],
  [17.09269, 80.50404],
  [17.1221, 80.51409],
  [17.11896, 80.52759],
  [17.13365, 80.5543],
  [17.13315, 80.56319],
  [17.15312, 80.58002],
  [17.12847, 80.61826],
  [17.12356, 80.64549],
  [17.11595, 80.64205],
  [17.10123, 80.67056],
  [17.08961, 80.6571],
  [17.07142, 80.64992],
  [17.06866, 80.65382],
  [17.06669, 80.67347],
  [17.07418, 80.69497],
  [17.08384, 80.69945],
  [17.07964, 80.73888],
  [17.06666, 80.76498],
  [17.05282, 80.82883],
  [17.04002, 80.84531],
  [17.07048, 80.87716],
  [17.0805, 80.86758],
  [17.10564, 80.87643],
  [17.12318, 80.86774],
  [17.13519, 80.87825],
  [17.16088, 80.87944],
  [17.1539, 80.90703],
  [17.1579, 80.924],
  [17.18353, 80.92644],
  [17.18979, 80.91845],
  [17.21979, 80.91888],
  [17.21934, 80.94128],
  [17.20412, 80.96029],
  [17.19137, 80.99436],
  [17.19445, 81.01543],
  [17.19038, 81.03127],
  [17.20712, 81.0495],
  [17.22493, 81.05461],
  [17.21533, 81.07961],
  [17.23039, 81.17398],
  [17.2547, 81.18759],
  [17.2691, 81.17817],
  [17.28772, 81.17666],
  [17.32487, 81.19041],
  [17.32041, 81.23356],
  [17.32584, 81.24567],
  [17.31725, 81.27403],
  [17.34596, 81.3053],
  [17.3746, 81.32263],
  [17.40878, 81.31238],
  [17.41831, 81.26854],
  [17.43308, 81.2455],
  [17.44179, 81.21176],
  [17.44964, 81.20526],
  [17.434, 81.20269],
  [17.4403, 81.18298],
  [17.44909, 81.17232],
  [17.46369, 81.17555],
  [17.4637, 81.14825],
  [17.48442, 81.15968],
  [17.48864, 81.14214],
  [17.49513, 81.14487],
  [17.51629, 81.13847],
  [17.52647, 81.12728],
  [17.50431, 81.09756],
  [17.5151, 81.08007],
  [17.52008, 81.0199],
  [17.52217, 81.01483],
  [17.53667, 81.01368],
  [17.56473, 80.9984],
  [17.5981, 80.96939],
  [17.60169, 80.9239],
  [17.59631, 80.88155],
  [17.60192, 80.8554],
  [17.62225, 80.84965],
  [17.63426, 80.8615],
  [17.63183, 80.88853],
  [17.64018, 80.89998],
  [17.63806, 80.91106],
  [17.65785, 80.91245],
  [17.66891, 80.89792],
  [17.67737, 80.90495],
  [17.68126, 80.88577],
  [17.70296, 80.89475],
  [17.73572, 80.88555],
  [17.74625, 80.90237],
  [17.74815, 80.91757],
  [17.76182, 80.92785],
  [17.76023, 80.94631],
  [17.77467, 80.95532],
  [17.78017, 80.97342],
  [17.74996, 80.99132],
  [17.74508, 81.01591],
  [17.74766, 81.04056],
  [17.73405, 81.05051],
  [17.73313, 81.05816],
  [17.77205, 81.10426],
  [17.77454, 81.096],
  [17.79807, 81.08558],
  [17.7865, 81.07326],
  [17.78236, 81.04661],
  [17.79828, 81.00824],
  [17.84906, 80.99644],
  [17.91677, 80.9984],
  [17.94352, 80.98802],
  [18.00665, 80.97962],
  [18.04152, 80.96426],
  [18.04777, 80.96966],
  [18.08624, 80.94926],
  [18.13243, 80.95551],
  [18.15418, 80.97874],
  [18.17879, 80.97903],
  [18.17693, 80.95766],
  [18.16703, 80.95162],
  [18.14455, 80.91417],
  [18.1403, 80.86667],
  [18.15124, 80.86016],
  [18.18983, 80.85854],
  [18.20538, 80.85291],
  [18.20817, 80.87097],
  [18.21395, 80.87261],
  [18.2335, 80.86594],
  [18.23581, 80.84343],
  [18.2423, 80.83672],
  [18.23945, 80.82359],
  [18.19441, 80.82407],
  [18.17155, 80.79911],
  [18.17033, 80.74494],
  [18.17722, 80.73683],
  [18.22211, 80.73719],
  [18.25093, 80.79174],
  [18.25934, 80.79414],
  [18.26635, 80.78034],
  [18.28746, 80.76929],
  [18.28988, 80.75951],
  [18.302, 80.75765],
  [18.30829, 80.74898],
  [18.33, 80.74763],
  [18.35479, 80.73153],
  [18.37882, 80.72942],
  [18.39113, 80.71959],
  [18.40102, 80.73196],
  [18.41286, 80.73484],
  [18.41515, 80.72289],
  [18.40973, 80.71829],
  [18.42143, 80.69895],
  [18.43766, 80.69831],
  [18.43968, 80.70541],
  [18.4474, 80.688],
  [18.45824, 80.68614],
  [18.4759, 80.65528],
  [18.50477, 80.63705],
  [18.51134, 80.64091],
  [18.52255, 80.63764],
  [18.5276, 80.61842],
  [18.55307, 80.5998],
  [18.58837, 80.5345],
  [18.61938, 80.51473],
  [18.63195, 80.48698],
  [18.62485, 80.46401],
  [18.63027, 80.4546],
  [18.61379, 80.4261],
  [18.60584, 80.39435],
  [18.59815, 80.38951],
  [18.61157, 80.37366],
  [18.596, 80.35495],
  [18.59547, 80.34583],
  [18.6143, 80.3327],
  [18.63629, 80.32599],
  [18.64305, 80.31717],
  [18.69119, 80.30029],
  [18.72164, 80.27844],
  [18.72441, 80.27091],
  [18.70637, 80.24848],
  [18.70266, 80.23463],
  [18.70575, 80.21278],
  [18.68083, 80.19657],
  [18.6833, 80.17871],
  [18.69974, 80.16863],
  [18.70101, 80.15771],
  [18.68055, 80.11813],
  [18.70731, 80.08851],
  [18.71054, 80.07459],
  [18.72329, 80.06463],
  [18.72509, 80.0528],
  [18.753, 80.03869],
  [18.75497, 80.02499],
  [18.77041, 80.01855],
  [18.77609, 80.001],
  [18.76996, 79.99306],
  [18.77385, 79.96416],
  [18.81111, 79.92053],
  [18.82994, 79.91579],
  [18.85021, 79.94765],
  [18.86665, 79.96161],
  [18.90453, 79.95362],
  [18.9429, 79.95705],
  [18.99211, 79.94163],
  [19.03259, 79.94027],
  [19.04934, 79.92793],
  [19.04027, 79.89923],
  [19.04104, 79.87111],
  [19.10244, 79.85844],
  [19.12407, 79.87376],
  [19.15162, 79.92533],
  [19.16952, 79.9459],
  [19.1801, 79.94483],
  [19.21066, 79.92546],
  [19.22574, 79.92451],
  [19.26415, 79.93636],
  [19.28907, 79.95057],
  [19.30306, 79.96588],
  [19.33596, 79.95909],
  [19.38158, 79.97183],
  [19.38868, 79.97968],
  [19.40038, 79.97794],
  [19.41624, 79.9724],
  [19.4497, 79.94761],
  [19.46984, 79.94482],
  [19.49606, 79.91451],
  [19.51053, 79.86459],
  [19.53282, 79.84564],
  [19.54343, 79.82843],
  [19.57405, 79.81633],
  [19.59969, 79.77861],
  [19.60864, 79.74309],
  [19.5845, 79.70901],
  [19.57399, 79.62944],
  [19.55969, 79.61415],
  [19.51457, 79.60297],
  [19.50729, 79.59616],
  [19.52419, 79.55294],
  [19.55468, 79.53994],
  [19.54313, 79.51862],
  [19.5202, 79.5186],
  [19.50571, 79.4984],
  [19.5063, 79.48264],
  [19.50021, 79.47143],
  [19.50959, 79.46897],
  [19.53727, 79.43334],
  [19.53806, 79.42257],
  [19.52977, 79.42048],
  [19.53568, 79.40533],
  [19.55834, 79.38569],
  [19.561, 79.37276],
  [19.57635, 79.36574],
  [19.57674, 79.31846],
  [19.56771, 79.31855],
  [19.56643, 79.31394],
  [19.59657, 79.30685],
  [19.59885, 79.27296],
  [19.6167, 79.24357],
  [19.60618, 79.23865],
  [19.59488, 79.24442],
  [19.5933, 79.25314],
  [19.57751, 79.25104],
  [19.55715, 79.23714],
  [19.53525, 79.24003],
  [19.52002, 79.23374],
  [19.521, 79.22117],
  [19.4941, 79.20386],
  [19.46909, 79.2236],
  [19.459, 79.19032],
  [19.47237, 79.16785],
  [19.48827, 79.16137],
  [19.52239, 79.1054],
  [19.53204, 79.09805],
  [19.53241, 79.07692],
  [19.54834, 79.04603],
  [19.54009, 78.99805],
  [19.54907, 78.99776],
  [19.56085, 78.98127],
  [19.54939, 78.97424],
  [19.55188, 78.94046],
  [19.56188, 78.93769],
  [19.56499, 78.95256],
  [19.5824, 78.97285],
  [19.59002, 78.9718],
  [19.60018, 78.95563],
  [19.63745, 78.96186],
  [19.6558, 78.95557],
  [19.67002, 78.90355],
  [19.66246, 78.88646],
  [19.65942, 78.89049],
  [19.65508, 78.88674],
  [19.65837, 78.85194],
  [19.6895, 78.85994],
  [19.7619, 78.84098],
  [19.75515, 78.82589],
  [19.76184, 78.81693],
  [19.75654, 78.80218],
  [19.77841, 78.78238],
  [19.77251, 78.75639],
  [19.78314, 78.74007],
  [19.78023, 78.73004],
  [19.76665, 78.71918],
  [19.77231, 78.70611],
  [19.78674, 78.70138],
  [19.79103, 78.69258],
  [19.80781, 78.64276],
  [19.80998, 78.619],
  [19.81761, 78.60733],
  [19.81585, 78.5723],
  [19.82409, 78.55202],
  [19.81893, 78.51504],
  [19.79755, 78.50724],
  [19.79269, 78.49026],
  [19.81734, 78.47248],
  [19.81364, 78.43739],
  [19.83186, 78.40301],
  [19.84609, 78.386],
  [19.88044, 78.38069],
  [19.8849, 78.33211],
  [19.89483, 78.32438],
  [19.90529, 78.33411],
  [19.91152, 78.33286],
  [19.91629, 78.31723],
  [19.9143, 78.30705],
  [19.87497, 78.29877],
  [19.85661, 78.28533],
  [19.84793, 78.28609],
  [19.84042, 78.30148],
  [19.83792, 78.33643],
  [19.81459, 78.33404],
  [19.80543, 78.35746],
  [19.78123, 78.36469],
  [19.73797, 78.34931],
  [19.73576, 78.34125],
  [19.71325, 78.34315],
  [19.70552, 78.31867],
  [19.69105, 78.31184],
  [19.68803, 78.28787],
  [19.69241, 78.27621],
  [19.66506, 78.26267],
  [19.646, 78.29048],
  [19.61944, 78.29392],
  [19.60707, 78.30559],
  [19.56932, 78.30371],
  [19.5679, 78.29731],
  [19.55898, 78.29358],
  [19.56246, 78.27527],
  [19.55397, 78.27433],
  [19.54141, 78.28396],
  [19.54223, 78.29325],
  [19.52762, 78.29042],
  [19.49681, 78.29868],
  [19.48108, 78.30924],
  [19.45614, 78.30436],
  [19.44853, 78.28699],
  [19.45615, 78.27046],
  [19.44847, 78.2687],
  [19.4352, 78.2465],
  [19.4288, 78.24453],
  [19.42675, 78.23563],
  [19.43302, 78.21998],
  [19.42848, 78.21161],
  [19.40675, 78.19509],
  [19.41226, 78.17621],
  [19.39459, 78.18769],
  [19.3493, 78.17217],
  [19.33492, 78.17625],
  [19.32583, 78.1923],
  [19.31489, 78.19376],
  [19.27855, 78.17669],
  [19.24762, 78.18179],
  [19.23758, 78.17534],
  [19.2294, 78.14457],
  [19.24864, 78.11706],
  [19.23937, 78.08917],
  [19.24321, 78.08237],
  [19.25483, 78.07912],
  [19.23712, 78.0557],
  [19.24343, 78.04164],
  [19.25063, 78.03596],
  [19.2706, 78.04253],
  [19.27903, 78.01484],
  [19.29471, 78.01352],
  [19.29979, 77.9987],
  [19.33561, 77.96188],
  [19.34245, 77.94515],
  [19.31625, 77.91157],
  [19.32046, 77.89434],
  [19.31329, 77.89006],
  [19.30419, 77.86348],
  [19.28382, 77.8656],
  [19.27795, 77.90348],
  [19.26822, 77.90759],
  [19.25646, 77.90287],
  [19.26089, 77.89003],
  [19.25502, 77.87143],
  [19.2264, 77.86603],
  [19.18959, 77.84775],
  [19.18035, 77.86052],
  [19.15467, 77.85256],
  [19.1343, 77.83409],
  [19.1181, 77.84159],
  [19.116, 77.84769],
  [19.08855, 77.85042],
  [19.08608, 77.8313],
  [19.10498, 77.81817],
  [19.10473, 77.80996],
  [19.07258, 77.79682],
  [19.05112, 77.80038],
  [19.06265, 77.76484],
  [19.03185, 77.76202],
  [19.0224, 77.76995],
  [19.00062, 77.77538],
  [18.97915, 77.77152],
  [18.97264, 77.78765],
  [18.98281, 77.79117],
  [18.9785, 77.82178],
  [18.95751, 77.81624],
  [18.94586, 77.81928],
  [18.94162, 77.83248],
  [18.94987, 77.84197],
  [18.94911, 77.85862],
  [18.90869, 77.84328],
  [18.90235, 77.85797],
  [18.90767, 77.87396],
  [18.9042, 77.88541],
  [18.88141, 77.89161],
  [18.88124, 77.90393],
  [18.86662, 77.90326],
  [18.85872, 77.93009],
  [18.85358, 77.92938],
  [18.85159, 77.93748],
  [18.84514, 77.9348],
  [18.84329, 77.94893],
  [18.82983, 77.94856],
  [18.82226, 77.93452],
  [18.8267, 77.9067],
  [18.80482, 77.83998],
  [18.68264, 77.78732],
  [18.68905, 77.77193],
  [18.70135, 77.77327],
  [18.70586, 77.76818],
  [18.70684, 77.76001],
  [18.70099, 77.75353],
  [18.68266, 77.74928],
  [18.66693, 77.73],
  [18.66098, 77.73574],
  [18.65608, 77.73023],
  [18.64514, 77.73053],
  [18.62128, 77.74569],
  [18.58921, 77.75037],
  [18.57521, 77.74041],
  [18.55679, 77.73853],
  [18.55517, 77.70159],
  [18.53089, 77.65589],
  [18.53883, 77.64593],
  [18.55179, 77.6521],
  [18.55493, 77.64794],
  [18.55494, 77.63965],
  [18.54391, 77.63403],
  [18.54812, 77.62766],
  [18.55367, 77.62928],
  [18.55084, 77.61522],
  [18.54447, 77.61253],
  [18.54988, 77.6101],
  [18.54894, 77.5964],
  [18.52666, 77.59072],
  [18.53019, 77.5966],
  [18.52229, 77.60031],
  [18.51285, 77.58778],
  [18.50399, 77.58594],
  [18.49619, 77.59443],
  [18.49636, 77.60474],
  [18.47684, 77.60316],
  [18.47691, 77.59431],
  [18.48471, 77.59228],
  [18.48678, 77.5764],
  [18.46981, 77.57289],
  [18.46858, 77.5486],
  [18.4604, 77.55079],
  [18.4562, 77.58364],
  [18.44679, 77.58533],
  [18.4373, 77.56421],
  [18.4447, 77.54059],
  [18.44211, 77.52755],
  [18.42891, 77.5282],
  [18.41924, 77.5567],
  [18.38889, 77.55163],
  [18.38588, 77.53863],
  [18.3727, 77.5255],
  [18.34646, 77.52237],
  [18.33866, 77.53162],
  [18.33141, 77.55806],
  [18.31811, 77.57051],
  [18.30883, 77.57143],
  [18.29809, 77.55329],
  [18.29191, 77.55144],
  [18.2848, 77.56217],
  [18.2933, 77.57261],
  [18.28538, 77.5819],
  [18.28128, 77.60547],
  [18.244, 77.57183],
  [18.21982, 77.58536],
  [18.20162, 77.57487],
  [18.20418, 77.56555],
  [18.19612, 77.56351],
  [18.19216, 77.57074],
  [18.16231, 77.58136],
  [18.15594, 77.59689],
  [18.13137, 77.59456],
  [18.10314, 77.60114],
  [18.08676, 77.597],
  [18.07667, 77.56597],
  [18.06373, 77.55747],
  [18.06521, 77.54838],
  [18.05613, 77.54768],
  [18.03582, 77.55383],
  [18.03158, 77.58064],
  [18.01169, 77.58963],
  [18.02023, 77.60598],
  [18.00985, 77.60752],
  [18.00649, 77.61971],
  [17.99678, 77.62783],
  [17.99887, 77.64895],
  [17.98025, 77.64826],
  [17.96828, 77.65582],
  [17.95001, 77.64953],
  [17.95232, 77.63726],
  [17.96738, 77.63306],
  [17.9596, 77.62459],
  [17.9558, 77.63293],
  [17.94667, 77.63256],
  [17.93949, 77.61873],
  [17.90406, 77.61908],
  [17.90783, 77.58611],
  [17.89384, 77.58604],
  [17.8806, 77.60041],
  [17.87309, 77.59912],
  [17.87542, 77.57644],
  [17.82007, 77.55407],
  [17.81938, 77.54895],
  [17.82848, 77.54674],
  [17.8279, 77.52827],
  [17.81293, 77.52908],
  [17.80545, 77.51498],
  [17.78595, 77.5066],
  [17.77993, 77.53755],
  [17.76397, 77.5549],
  [17.76649, 77.56919],
  [17.74891, 77.56858],
  [17.73577, 77.54865],
  [17.72684, 77.54601],
  [17.72603, 77.52205],
  [17.71629, 77.50919],
  [17.71551, 77.4971],
  [17.70813, 77.49231],
  [17.6947, 77.45248],
  [17.67448, 77.45487],
  [17.65943, 77.44897],
  [17.63418, 77.45594],
  [17.60934, 77.44877],
  [17.60941, 77.44481],
  [17.58397, 77.44316],
  [17.58076, 77.46186],
  [17.56681, 77.47809],
  [17.56836, 77.49411],
  [17.54673, 77.50007],
  [17.54228, 77.50694],
  [17.57537, 77.52843],
  [17.57544, 77.53748],
  [17.55174, 77.5506],
  [17.56452, 77.59384],
  [17.53431, 77.59694],
  [17.53476, 77.6121],
  [17.52364, 77.628],
  [17.52283, 77.66205],
  [17.50862, 77.67549],
  [17.51094, 77.68884],
  [17.49894, 77.69256],
  [17.47668, 77.68909],
  [17.48274, 77.65236],
  [17.50659, 77.65717],
  [17.49608, 77.64792],
  [17.47757, 77.64482],
  [17.47289, 77.61527],
  [17.44595, 77.61431],
  [17.44416, 77.60296],
  [17.45617, 77.57623],
  [17.43072, 77.5759],
  [17.44375, 77.53734],
  [17.43087, 77.51304],
  [17.41419, 77.51421],
  [17.4061, 77.53788],
  [17.388, 77.52433],
  [17.3805, 77.53319],
  [17.37072, 77.52984],
  [17.36039, 77.5158],
  [17.355, 77.48386],
  [17.36152, 77.47447],
  [17.37073, 77.47914],
  [17.37399, 77.45365],
  [17.33124, 77.45605],
  [17.29192, 77.43797],
  [17.28725, 77.45492],
  [17.279, 77.45858],
  [17.25647, 77.42637],
  [17.23763, 77.42046],
  [17.24121, 77.40831],
  [17.22254, 77.38023],
  [17.2099, 77.40379],
  [17.20754, 77.39645],
  [17.1944, 77.39393],
  [17.19557, 77.37231],
  [17.15879, 77.36377],
  [17.15267, 77.37821],
  [17.13995, 77.37796],
  [17.13292, 77.40386],
  [17.12452, 77.4067],
  [17.11, 77.46366],
  [17.09409, 77.46289],
  [17.07924, 77.48102],
  [17.06881, 77.47996],
  [17.04718, 77.48814],
  [17.04273, 77.49669],
  [17.0271, 77.49498],
  [17.01411, 77.50257],
  [17.00938, 77.50224],
  [16.99603, 77.47955],
  [16.97044, 77.48138],
  [16.95715, 77.47218],
  [16.95662, 77.46527],
  [16.9396, 77.46832],
  [16.92986, 77.46424],
  [16.92807, 77.46945],
  [16.91921, 77.46947],
  [16.91391, 77.45405],
  [16.8506, 77.46409],
  [16.83019, 77.45712],
  [16.80593, 77.46574],
  [16.80233, 77.4743],
  [16.78838, 77.47654],
  [16.78125, 77.47453],
  [16.78047, 77.46723],
  [16.78914, 77.43953],
  [16.77472, 77.43792],
  [16.76252, 77.44318],
  [16.72892, 77.42699],
  [16.72314, 77.431],
  [16.72289, 77.4261],
  [16.71664, 77.42771],
  [16.71169, 77.4385],
  [16.72074, 77.44722],
  [16.71657, 77.47408],
  [16.68704, 77.46984],
  [16.67632, 77.46393],
  [16.67932, 77.44775],
  [16.66986, 77.44259],
  [16.66859, 77.4189],
  [16.65845, 77.41905],
  [16.65622, 77.42976],
  [16.64534, 77.43863],
  [16.6414, 77.43438],
  [16.63925, 77.44472],
  [16.65429, 77.46244],
  [16.65012, 77.47614],
  [16.61676, 77.45368],
  [16.60977, 77.46783],
  [16.59885, 77.46743],
  [16.59768, 77.46229],
  [16.58549, 77.46226],
  [16.58716, 77.43974],
  [16.5689, 77.42379],
  [16.56999, 77.39291],
  [16.5512, 77.40379],
  [16.54894, 77.41905],
  [16.52239, 77.41915],
  [16.51732, 77.41692],
  [16.52153, 77.40224],
  [16.51372, 77.37782],
  [16.5046, 77.3701],
  [16.48869, 77.36905],
  [16.49108, 77.35147],
  [16.48592, 77.3296],
  [16.49618, 77.29875],
  [16.47669, 77.29403],
  [16.47253, 77.26503],
  [16.47745, 77.24574],
  [16.47266, 77.23591],
  [16.45186, 77.26211],
  [16.43048, 77.26899],
  [16.40872, 77.28825],
  [16.39539, 77.33345],
  [16.38386, 77.34913],
  [16.38558, 77.37808],
  [16.36625, 77.42098],
  [16.38078, 77.44102],
  [16.38503, 77.48972],
  [16.37585, 77.52343],
  [16.35822, 77.5388],
  [16.34095, 77.57275],
  [16.34222, 77.59541],
  [16.33339, 77.58806],
  [16.31814, 77.59541],
  [16.30219, 77.59204],
  [16.29282, 77.59775],
  [16.29136, 77.58203],
  [16.30362, 77.56891],
  [16.30165, 77.56323],
  [16.29173, 77.54511],
  [16.26682, 77.53693],
  [16.27805, 77.5219],
  [16.27582, 77.50484],
  [16.26308, 77.50243],
  [16.2552, 77.4901],
  [16.22932, 77.49237],
  [16.22781, 77.51569],
  [16.22198, 77.51502],
  [16.22174, 77.50118],
  [16.19858, 77.49951],
  [16.163, 77.48618],
  [16.1596, 77.4907],
  [16.11964, 77.48982],
  [16.12061, 77.50025],
  [16.10805, 77.5133],
  [16.10621, 77.50096],
  [16.08637, 77.49369],
  [16.07966, 77.5069],
  [16.03701, 77.49403],
  [16.01135, 77.50444],
  [16.0081, 77.51408],
  [15.98041, 77.50959],
  [15.96693, 77.51984],
  [15.92681, 77.51347]
];

/**
 * Retrieve state boundary polygon coordinates [[lat, lng], ...]
 * Falls back to bounding box polygon if detailed contour is not pre-configured
 */
export function getStateBoundaryPolygon(stateId) {
  if (stateId === 'punjab') return PUNJAB_BOUNDARY_POLYGON;
  if (stateId === 'delhi') return DELHI_BOUNDARY_POLYGON;
  if (stateId === 'telangana') return TELANGANA_BOUNDARY_POLYGON;

  const st = INDIAN_STATES.find((s) => s.id === stateId);
  if (!st || !st.bounds) return null;
  const b = st.bounds; // [[south, west], [north, east]]
  return [
    [b[1][0], b[0][1]], // North-West
    [b[1][0], b[1][1]], // North-East
    [b[0][0], b[1][1]], // South-East
    [b[0][0], b[0][1]], // South-West
    [b[1][0], b[0][1]]  // Closing loop
  ];
}

