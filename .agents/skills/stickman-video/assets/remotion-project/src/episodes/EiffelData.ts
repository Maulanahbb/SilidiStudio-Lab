export type EiffelShot=[string,string,string,string,string];
export interface EiffelInfo{variant:"a"|"b";kind:string;shots:EiffelShot[]}
export const EIFFEL:Record<string,EiffelInfo>={
  "eiffel_a_01_hero": {
    "variant": "a",
    "kind": "hero",
    "shots": [
      [
        "reveal",
        "number",
        "PARIS",
        "300 m",
        "Target tinggi rancangan"
      ],
      [
        "host",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "under",
        "line",
        "1887",
        "TITIK AWAL",
        "Champ de Mars"
      ],
      [
        "rewind",
        "date",
        "26 JANUARI",
        "1887",
        "Pembangunan dimulai"
      ]
    ]
  },
  "eiffel_a_02_foundation": {
    "variant": "a",
    "kind": "foundation",
    "shots": [
      [
        "site",
        "steps",
        "TAHAP 01",
        "FONDASI",
        "Empat tumpuan"
      ],
      [
        "dig",
        "line",
        "PENAMPANG",
        "BETON + KERIKIL",
        "Ilustrasi lapisan tanah"
      ],
      [
        "caisson",
        "technical",
        "SISI SEINE",
        "CAISSON",
        "Kotak kedap air"
      ],
      [
        "caissonclose",
        "minimal",
        "",
        "",
        ""
      ]
    ]
  },
  "eiffel_a_03_factory": {
    "variant": "a",
    "kind": "factory",
    "shots": [
      [
        "workshop",
        "steps",
        "TAHAP 02",
        "PREFABRIKASI",
        "Komponen dibuat di bengkel"
      ],
      [
        "bench",
        "line",
        "DESAIN",
        "0,1 mm",
        "Ketelitian gambar kerja"
      ],
      [
        "transport",
        "number",
        "KOMPONEN",
        "18.038",
        "Bagian logam"
      ],
      [
        "benchside",
        "minimal",
        "",
        "",
        ""
      ]
    ]
  },
  "eiffel_a_04_rivet": {
    "variant": "a",
    "kind": "rivet",
    "shots": [
      [
        "rivetwide",
        "steps",
        "TAHAP 03",
        "PAKU KELING",
        "Ilustrasi sambungan"
      ],
      [
        "rivetmacro",
        "technical",
        "01",
        "PANASKAN",
        "Paku merah membara"
      ],
      [
        "rivetimpact",
        "line",
        "02",
        "BENTUK KEPALA",
        "Sambungan besi"
      ],
      [
        "rivetcool",
        "number",
        "TOTAL",
        "2,5 JUTA",
        "Paku keling"
      ]
    ]
  },
  "eiffel_a_05_legs": {
    "variant": "a",
    "kind": "legs",
    "shots": [
      [
        "legwide",
        "date",
        "1 JULI",
        "1887",
        "Perakitan kaki dimulai"
      ],
      [
        "leglow",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "scaffold",
        "line",
        "PENOPANG",
        "PERANCAH KAYU",
        "Penyangga sementara"
      ],
      [
        "legtrack",
        "minimal",
        "",
        "",
        ""
      ]
    ]
  },
  "eiffel_a_06_join": {
    "variant": "a",
    "kind": "join",
    "shots": [
      [
        "jointwide",
        "steps",
        "TAHAP 05",
        "MENYATUKAN KAKI",
        "Lantai pertama"
      ],
      [
        "jack",
        "technical",
        "PRESISI",
        "DONGKRAK",
        "Koreksi posisi sementara"
      ],
      [
        "joint",
        "line",
        "SAMBUNGAN",
        "LUBANG SEJAJAR",
        "Ilustrasi penyetelan"
      ],
      [
        "deck",
        "date",
        "1 APRIL",
        "1888",
        "Lantai pertama tercapai"
      ]
    ]
  },
  "eiffel_a_07_rise": {
    "variant": "a",
    "kind": "rise",
    "shots": [
      [
        "riseground",
        "steps",
        "TAHAP 06",
        "RANGKA MENJULANG",
        "Pemasangan bertahap"
      ],
      [
        "hoist",
        "line",
        "ALAT ANGKAT",
        "CRANE UAP",
        "Ilustrasi mekanisme"
      ],
      [
        "riseorbit",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "second",
        "date",
        "14 AGUSTUS",
        "1888",
        "Lantai kedua tercapai"
      ],
      [
        "upper",
        "number",
        "LANTAI KEDUA",
        "115 m",
        "Dari permukaan tanah"
      ]
    ]
  },
  "eiffel_a_08_summit": {
    "variant": "a",
    "kind": "summit",
    "shots": [
      [
        "upper",
        "steps",
        "TAHAP 07",
        "PUNCAK",
        "Penyelesaian rangka"
      ],
      [
        "summit",
        "date",
        "31 MARET",
        "1889",
        "Perakitan selesai"
      ],
      [
        "aerial",
        "number",
        "WAKTU",
        "2 TAHUN",
        "2 bulan, 5 hari"
      ],
      [
        "topdown",
        "minimal",
        "",
        "",
        ""
      ]
    ]
  },
  "eiffel_a_09_final": {
    "variant": "a",
    "kind": "final",
    "shots": [
      [
        "host",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "under",
        "line",
        "1889",
        "REKONSTRUKSI UTUH",
        "Struktur besi"
      ],
      [
        "aerial",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "reveal",
        "hero",
        "MADEVERSE",
        "EIFFEL",
        "Paris, 1889"
      ]
    ]
  },
  "eiffel_b_01_hero": {
    "variant": "b",
    "kind": "hero",
    "shots": [
      [
        "under",
        "number",
        "MASALAH UTAMA",
        "4 KAKI",
        "Miring ke arah pusat"
      ],
      [
        "host",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "jointwide",
        "technical",
        "PRESISI",
        "SATU TITIK TEMU",
        "Ilustrasi tantangan"
      ],
      [
        "rewind",
        "date",
        "JULI",
        "1887",
        "Perakitan struktur"
      ]
    ]
  },
  "eiffel_b_02_foundation": {
    "variant": "b",
    "kind": "foundation",
    "shots": [
      [
        "site",
        "diagram",
        "TUMPUAN",
        "4 FONDASI",
        "Susunan kaki"
      ],
      [
        "dig",
        "technical",
        "PENAMPANG",
        "BETON",
        "Lapisan pendukung"
      ],
      [
        "caisson",
        "line",
        "SISI SUNGAI",
        "UDARA BERTEKANAN",
        "Ilustrasi caisson"
      ],
      [
        "caissonclose",
        "minimal",
        "",
        "",
        ""
      ]
    ]
  },
  "eiffel_b_03_factory": {
    "variant": "b",
    "kind": "factory",
    "shots": [
      [
        "benchside",
        "steps",
        "01",
        "KOMPONEN BESI",
        "Produksi di bengkel"
      ],
      [
        "bench",
        "technical",
        "KETELITIAN",
        "0,1 mm",
        "Akurasi gambar"
      ],
      [
        "transport",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "workshop",
        "number",
        "TOTAL",
        "18.038",
        "Komponen logam"
      ]
    ]
  },
  "eiffel_b_04_legs": {
    "variant": "b",
    "kind": "legs",
    "shots": [
      [
        "leglow",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "legwide",
        "diagram",
        "02",
        "EMPAT KAKI",
        "Struktur terpisah"
      ],
      [
        "scaffold",
        "technical",
        "PENOPANG",
        "RANGKA KAYU",
        "Sebelum kaki terhubung"
      ],
      [
        "legtrack",
        "minimal",
        "",
        "",
        ""
      ]
    ]
  },
  "eiffel_b_05_join": {
    "variant": "b",
    "kind": "join",
    "shots": [
      [
        "jack",
        "technical",
        "03",
        "DONGKRAK HIDROLIK",
        "Penyesuaian sementara"
      ],
      [
        "jackside",
        "line",
        "KOTAK PASIR",
        "KOREKSI POSISI",
        "Ilustrasi mekanisme"
      ],
      [
        "jointwide",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "joint",
        "diagram",
        "KUNCI PRESISI",
        "SEJAJAR",
        "Lubang untuk paku keling"
      ],
      [
        "deck",
        "date",
        "1 APRIL",
        "1888",
        "Lantai pertama tercapai"
      ]
    ]
  },
  "eiffel_b_06_rivet": {
    "variant": "b",
    "kind": "rivet",
    "shots": [
      [
        "rivetmacro",
        "technical",
        "04",
        "PAKU PANAS",
        "Paku masuk ke lubang"
      ],
      [
        "rivetimpact",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "rivetcool",
        "line",
        "MENDINGIN",
        "SAMBUNGAN RAPAT",
        "Ilustrasi proses"
      ],
      [
        "rivetwide",
        "number",
        "TOTAL",
        "2,5 JUTA",
        "Paku keling"
      ]
    ]
  },
  "eiffel_b_07_rise": {
    "variant": "b",
    "kind": "rise",
    "shots": [
      [
        "deck",
        "steps",
        "05",
        "LANJUT KE ATAS",
        "Struktur mulai menyatu"
      ],
      [
        "hoist",
        "technical",
        "CRANE UAP",
        "RELAI ANGKAT",
        "Ilustrasi pengangkatan"
      ],
      [
        "riseorbit",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "second",
        "number",
        "LANTAI KEDUA",
        "115 m",
        "Elevasi platform"
      ],
      [
        "upper",
        "minimal",
        "",
        "",
        ""
      ]
    ]
  },
  "eiffel_b_08_wind": {
    "variant": "b",
    "kind": "wind",
    "shots": [
      [
        "profile",
        "line",
        "BENTUK",
        "DASAR LEBAR",
        "Geometri empat kaki"
      ],
      [
        "wind",
        "technical",
        "GAYA ANGIN",
        "BENTUK MELENGKUNG",
        "Ilustrasi arah gaya"
      ],
      [
        "under",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "aerial",
        "number",
        "SKALA",
        "300 m",
        "Target tinggi rancangan"
      ]
    ]
  },
  "eiffel_b_09_final": {
    "variant": "b",
    "kind": "final",
    "shots": [
      [
        "host",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "topdown",
        "minimal",
        "",
        "",
        ""
      ],
      [
        "aerial",
        "date",
        "31 MARET",
        "1889",
        "Perakitan selesai"
      ],
      [
        "reveal",
        "hero",
        "MADEVERSE",
        "EIFFEL",
        "Rekayasa dalam skala raksasa"
      ]
    ]
  }
};
export function eiffelBeat(id:string,f:number,d:number){const info=EIFFEL[id];if(!info)throw Error("Unregistered shot "+id);const t=Math.max(0,Math.min(.999999,f/Math.max(1,d)));const beat=Math.min(info.shots.length-1,Math.floor(t*info.shots.length));return {info,t,beat,u:t*info.shots.length-beat,shot:info.shots[beat]};}
