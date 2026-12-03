export type MonasKind = "hero"|"foundation"|"base"|"rise"|"gallery"|"flame"|"measure"|"final";
export type MonasVariant="a"|"b"|"c";
export type InfoLabel=[string,string,string];
export interface MonasSceneInfo {variant:MonasVariant;kind:MonasKind;labels:InfoLabel[]}
export const MONAS_INFO:Record<string,MonasSceneInfo>={
  "monas_a_01_hero": {
    "variant": "a",
    "kind": "hero",
    "labels": [
      [
        "JAKARTA",
        "132 METER",
        "Monumen Nasional"
      ],
      [
        "KILAS BALIK",
        "1961 – 1975",
        "Dari gagasan ke monumen"
      ],
      [
        "01",
        "AWAL PEMBANGUNAN",
        "Lapangan Merdeka"
      ]
    ]
  },
  "monas_a_02_foundation": {
    "variant": "a",
    "kind": "foundation",
    "labels": [
      [
        "17 AGUSTUS",
        "1961",
        "Pemancangan pertama"
      ],
      [
        "FONDASI",
        "TIANG PANCANG",
        "Ilustrasi konstruksi"
      ],
      [
        "PENAMPANG",
        "STRUKTUR DASAR",
        "Susunan skematis"
      ]
    ]
  },
  "monas_a_03_base": {
    "variant": "a",
    "kind": "base",
    "labels": [
      [
        "02",
        "PELATARAN CAWAN",
        "Tahap pembentukan dasar"
      ],
      [
        "GEOMETRI",
        "45 × 45 m",
        "Pelataran cawan"
      ]
    ]
  },
  "monas_a_04_rise": {
    "variant": "a",
    "kind": "rise",
    "labels": [
      [
        "03",
        "BATANG TUGU",
        "Struktur menjulang"
      ],
      [
        "MATERIAL",
        "MARMER",
        "Lapisan luar tugu"
      ],
      [
        "PELATARAN PUNCAK",
        "115 m",
        "Dari permukaan tanah"
      ]
    ]
  },
  "monas_a_05_flame": {
    "variant": "a",
    "kind": "flame",
    "labels": [
      [
        "04",
        "LIDAH API",
        "Ilustrasi pengangkatan"
      ],
      [
        "MATERIAL",
        "LAPISAN EMAS",
        "Mahkota Monas"
      ],
      [
        "SIMBOL",
        "API KEMERDEKAAN",
        "Semangat perjuangan"
      ]
    ]
  },
  "monas_a_06_final": {
    "variant": "a",
    "kind": "final",
    "labels": [
      [
        "12 JULI",
        "1975",
        "Dibuka untuk umum"
      ],
      [
        "LAPANGAN MERDEKA",
        "MONAS",
        "Ikon nasional"
      ],
      [
        "INDONESIA",
        "132 m",
        "Monumen perjuangan"
      ]
    ]
  },
  "monas_b_01_hero": {
    "variant": "b",
    "kind": "hero",
    "labels": [
      [
        "BEDAH STRUKTUR",
        "132 METER",
        "Monumen Nasional"
      ],
      [
        "SISTEM BANGUNAN",
        "DARI DASAR",
        "Ilustrasi arsitektur"
      ],
      [
        "ANATOMI",
        "SAMPAI PUNCAK",
        "Model rekonstruksi"
      ]
    ]
  },
  "monas_b_02_foundation": {
    "variant": "b",
    "kind": "foundation",
    "labels": [
      [
        "LAPIS 01",
        "FONDASI",
        "Ilustrasi penampang"
      ],
      [
        "1961",
        "TIANG PERTAMA",
        "Awal pembangunan"
      ],
      [
        "DI BAWAH",
        "STRUKTUR DASAR",
        "Bukan gambar teknik asli"
      ]
    ]
  },
  "monas_b_03_base": {
    "variant": "b",
    "kind": "base",
    "labels": [
      [
        "LAPIS 02",
        "CAWAN",
        "Bentuk peralihan"
      ],
      [
        "DIMENSI",
        "45 × 45 m",
        "Pelataran cawan"
      ]
    ]
  },
  "monas_b_04_gallery": {
    "variant": "b",
    "kind": "gallery",
    "labels": [
      [
        "LAPIS 03",
        "MUSEUM",
        "Ilustrasi ruang sejarah"
      ],
      [
        "RUANG SEJARAH",
        "8 m",
        "Tinggi ruang museum"
      ]
    ]
  },
  "monas_b_05_rise": {
    "variant": "b",
    "kind": "rise",
    "labels": [
      [
        "LAPIS 04",
        "TUGU PERSEGI",
        "Lapisan marmer"
      ],
      [
        "PERSPEKTIF",
        "STRUKTUR VERTIKAL",
        "Dari cawan ke puncak"
      ],
      [
        "OBSERVASI",
        "115 m",
        "Pelataran pandang"
      ]
    ]
  },
  "monas_b_06_flame": {
    "variant": "b",
    "kind": "flame",
    "labels": [
      [
        "LAPIS 05",
        "MAHKOTA",
        "Ilustrasi pemasangan"
      ],
      [
        "LIDAH API",
        "BERLAPIS EMAS",
        "Detail material"
      ],
      [
        "TOTAL",
        "132 m",
        "Tinggi monumen"
      ]
    ]
  },
  "monas_b_07_final": {
    "variant": "b",
    "kind": "final",
    "labels": [
      [
        "REKONSTRUKSI",
        "STRUKTUR UTUH",
        "Lima bagian visual"
      ],
      [
        "PUNCAK",
        "API KEMERDEKAAN",
        "Monas Jakarta"
      ],
      [
        "MADEVERSE",
        "MONUMEN NASIONAL",
        "Indonesia"
      ]
    ]
  },
  "monas_c_01_hero": {
    "variant": "c",
    "kind": "hero",
    "labels": [
      [
        "TERSEMBUNYI",
        "17 • 8 • 45",
        "Di dalam rancangan Monas"
      ],
      [
        "KODE BANGUNAN",
        "MONUMEN NASIONAL",
        "Angka yang punya makna"
      ],
      [
        "KILAS BALIK",
        "1961",
        "Awal rekonstruksi"
      ]
    ]
  },
  "monas_c_02_foundation": {
    "variant": "c",
    "kind": "foundation",
    "labels": [
      [
        "AWAL",
        "17 AGUSTUS 1961",
        "Pemancangan pertama"
      ],
      [
        "FONDASI",
        "ILUSTRASI KONSTRUKSI",
        "Model skematis"
      ],
      [
        "LANJUT",
        "STRUKTUR DASAR",
        "Dari tanah ke monumen"
      ]
    ]
  },
  "monas_c_03_base": {
    "variant": "c",
    "kind": "base",
    "labels": [
      [
        "ANGKA 01",
        "17 METER",
        "Tinggi pelataran cawan"
      ],
      [
        "17",
        "17 AGUSTUS",
        "Angka hari"
      ]
    ]
  },
  "monas_c_04_gallery": {
    "variant": "c",
    "kind": "gallery",
    "labels": [
      [
        "ANGKA 02",
        "8 METER",
        "Tinggi ruang museum"
      ],
      [
        "8",
        "AGUSTUS",
        "Angka bulan"
      ]
    ]
  },
  "monas_c_05_measure": {
    "variant": "c",
    "kind": "measure",
    "labels": [
      [
        "ANGKA 03",
        "45 × 45 m",
        "Ukuran pelataran cawan"
      ],
      [
        "45",
        "1945",
        "Angka tahun kemerdekaan"
      ],
      [
        "KODE LENGKAP",
        "17 • 8 • 45",
        "17 Agustus 1945"
      ]
    ]
  },
  "monas_c_06_rise": {
    "variant": "c",
    "kind": "rise",
    "labels": [
      [
        "VERTIKAL",
        "BATANG TUGU",
        "Lapisan marmer"
      ],
      [
        "MENUJU PUNCAK",
        "115 m",
        "Pelataran pandang"
      ],
      [
        "SKALA",
        "MONAS",
        "Menjulang di Jakarta"
      ]
    ]
  },
  "monas_c_07_flame": {
    "variant": "c",
    "kind": "flame",
    "labels": [
      [
        "MAHKOTA",
        "LIDAH API",
        "Ilustrasi pemasangan"
      ],
      [
        "SIMBOL",
        "API KEMERDEKAAN",
        "Semangat perjuangan"
      ],
      [
        "EMAS",
        "PUNCAK MONAS",
        "Detail rekonstruksi"
      ]
    ]
  },
  "monas_c_08_final": {
    "variant": "c",
    "kind": "final",
    "labels": [
      [
        "MAKNA",
        "17 AGUSTUS 1945",
        "Tanggal kemerdekaan"
      ],
      [
        "INDONESIA",
        "MONUMEN NASIONAL",
        "Monas"
      ],
      [
        "MADEVERSE",
        "17 • 8 • 45",
        "Sejarah dalam arsitektur"
      ]
    ]
  }
};
export function monasBeat(id:string,frame:number,duration:number){const info=MONAS_INFO[id];if(!info)throw new Error("Unknown Monas scene: "+id);const t=Math.max(0,Math.min(.999999,frame/Math.max(1,duration)));const beat=Math.min(info.labels.length-1,Math.floor(t*info.labels.length));return {info,t,beat,beatT:t*info.labels.length-beat,label:info.labels[beat]};}
