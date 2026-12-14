import {State,DEFAULT,ease} from './model';
export type Icon='water'|'blocks'|'shield'|'tool'|'arrow'|'depth'|'pressure'|'layers';
type Beat={from:number;to:number;tag:string;second:string;icon:Icon;headline:string;sub:string};
const b=(from:number,to:number,tag:string,second:string,icon:Icon,headline:string,sub:string):Beat=>({from,to,tag,second,icon,headline,sub});
// Scene-local editorial estimates, not ASR word timestamps. Preserve measured audio and scene boundaries.
export const BEATS:Beat[][]=[
 [b(0,250,'REKAYASA BAWAH LAUT','POTONGAN MELINTANG','water','JALAN DI BAWAH LAUT','Bagaimana air tidak masuk?'),b(250,522,'METODE IMMERSED TUBE','BUKAN BOR MEMANJANG','blocks','DIRAKIT PER ELEMEN','Dua bagian beton membentuk satu jalur')],
 [b(0,210,'PROSES FABRIKASI','DETAIL BETON','tool','DIBUAT DI DARAT','Beton dicetak sebagai elemen terowongan'),b(210,422,'PENUTUP SEMENTARA','PENCEGAH AIR MASUK','shield','KEDUA UJUNG DITUTUP','Elemen disiapkan untuk diapungkan')],
 [b(0,155,'PENGERUKAN','DASAR LAUT','tool','PARIT DASAR LAUT','Material dasar laut diangkat'),b(155,308,'FONDASI','LAPIS PENOPANG','layers','FONDASI DISIAPKAN','Dasar galian menopang elemen')],
 [b(0,307,'TRANSPORTASI','ELEMEN TERTUTUP','arrow','DITARIK KE LOKASI','Kapal tunda menarik elemen')],
 [b(0,283,'PENGENDALIAN POSISI','ARAH TURUN','depth','TURUN DENGAN KONTROL','Pemberat dan kabel menuntun elemen')],
 [b(0,220,'PENYELARASAN','ELEMEN BETON','blocks','DUA ELEMEN BERTEMU','Elemen baru bergerak menuju sambungan'),b(220,460,'DETAIL KOMPONEN','TITIK KRITIS','shield','SEGEL KARET','Ruang berisi air di antara penutup')],
 [b(0,258,'PENGERINGAN','ALIRAN AIR','water','AIR DIPOMPA KELUAR','Ruang sambungan dikeringkan'),b(258,496,'BEDA TEKANAN','SKEMA DIPERBESAR','pressure','SEGEL MAKIN RAPAT','Tekanan air membantu merapatkan sambungan')],
 [b(0,270,'PEMBONGKARAN','PENUTUP SEMENTARA','tool','PENUTUP DILEPAS','Sesudah sambungan diamankan'),b(270,529,'PERLINDUNGAN','METODE PUZZLE','layers','PUZZLE DI DASAR LAUT','Elemen dilindungi dengan timbunan')]
];
export function beatAt(s:State){const local=s.frame-s.start;const row=BEATS[s.i];const beat=row.find(x=>local>=x.from&&local<x.to)??row[row.length-1];return {beat,local,progress:ease((local-beat.from)/18),badgeOpacity:ease((local-beat.from)/12)*ease((beat.to-1-local)/12)};}
export function auditBeats(){for(const [i,row] of BEATS.entries()){let p=0;for(const x of row){if(x.from!==p||x.to-x.from<48||!x.headline||!x.sub)throw Error('Invalid editorial beat '+i);p=x.to;}if(p!==DEFAULT.sceneFrames[i])throw Error('Beat coverage mismatch '+i);}return BEATS.reduce((n,r)=>n+r.length,0);}
