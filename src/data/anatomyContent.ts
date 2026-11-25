export type AppMode =
  | 'wajah'
  | 'transparan'
  | 'mata'
  | 'telinga'
  | 'cahaya'
  | 'bunyi'
  | 'perbandingan'
  | 'jelajah';

export type LightSourceType = 'matahari' | 'lampu' | 'senter' | 'pantulan';
export type SoundSourceType = 'lonceng' | 'speaker' | 'drum' | 'penggaris';

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

export interface GlossaryTerm {
  term: string;
  medicalName: string;
  summary: string;
}

export interface MechanismStep {
  id: string;
  index: number;
  title: string;
  scientificTerm: string;
  description: string;
  highlightKey: string;
  organId?: string;
  calloutPos: [number, number, number];
  camera: CameraPreset;
  glossaryTerms: GlossaryTerm[];
}

export interface OrganDetail {
  id: string;
  organGroup: 'mata' | 'telinga';
  subGroup: string;
  isCoreGrade5?: boolean;
  name: string;
  medicalName: string;
  location: string;
  functionText: string;
  howItWorks: string;
  funFact: string;
  calloutPos: [number, number, number];
  camera: CameraPreset;
}

export const MODE_CAMERA_PRESETS: Record<AppMode, CameraPreset> = {
  wajah: {
    position: [0.35, 1.82, 4.35],
    target: [0, 1.54, 0.05],
  },
  transparan: {
    position: [1.65, 1.88, 3.65],
    target: [0.15, 1.62, 0.08],
  },
  mata: {
    position: [1.9, 1.78, 1.66],
    target: [0.32, 1.66, 0.66],
  },
  telinga: {
    position: [0.84, 1.7, -2.25],
    target: [0.68, 1.58, -0.05],
  },
  cahaya: {
    position: [2.38, 1.84, 2.18],
    target: [0.34, 1.66, 0.85],
  },
  bunyi: {
    position: [1.14, 1.74, -2.75],
    target: [0.96, 1.59, -0.05],
  },
  perbandingan: {
    position: [0, 1.72, 3.35],
    target: [0, 1.62, 0.1],
  },
  jelajah: {
    position: [1.45, 1.84, 3.55],
    target: [0.15, 1.6, 0.1],
  },
};

export const FACE_HOTSPOTS: Array<{
  mode: 'mata' | 'telinga';
  label: string;
  sublabel: string;
  position: [number, number, number];
}> = [
  {
    mode: 'mata',
    label: 'Mata',
    sublabel: 'Petualangan Cahaya',
    position: [0.34, 1.69, 0.98],
  },
  {
    mode: 'telinga',
    label: 'Telinga',
    sublabel: 'Petualangan Bunyi',
    position: [1.02, 1.56, -0.04],
  },
];

export const LIGHT_SOURCE_OPTIONS: Array<{
  id: LightSourceType;
  label: string;
  category: string;
  note: string;
}> = [
  {
    id: 'matahari',
    label: 'Matahari',
    category: 'Sumber Cahaya Alami',
    note: 'Matahari menghasilkan cahaya sendiri yang sangat terang untuk menerangi Bumi.',
  },
  {
    id: 'lampu',
    label: 'Lampu',
    category: 'Sumber Cahaya Buatan',
    note: 'Lampu menghasilkan cahaya sendiri saat listrik mengalir, membantu kita melihat di malam hari.',
  },
  {
    id: 'senter',
    label: 'Senter',
    category: 'Sumber Cahaya Arah',
    note: 'Senter memancarkan berkas cahaya ke arah benda agar benda di tempat gelap dapat terlihat.',
  },
  {
    id: 'pantulan',
    label: 'Benda (Bunga)',
    category: 'Memantulkan Cahaya',
    note: 'Bunga tidak menghasilkan cahaya sendiri. Kita melihatnya karena bunga memantulkan cahaya ke mata.',
  },
];

export const SOUND_SOURCE_OPTIONS: Array<{
  id: SoundSourceType;
  label: string;
  note: string;
}> = [
  {
    id: 'lonceng',
    label: 'Lonceng',
    note: 'Badan lonceng bergetar saat dipukul dan mendorong udara di sekitarnya membentuk gelombang bunyi.',
  },
  {
    id: 'speaker',
    label: 'Speaker',
    note: 'Membran speaker bergerak maju-mundur dengan cepat sehingga menggetarkan udara menjadi suara.',
  },
  {
    id: 'drum',
    label: 'Drum',
    note: 'Kulit drum bergetar naik-turun saat dipukul stik dan menghasilkan bunyi yang merambat lewat udara.',
  },
  {
    id: 'penggaris',
    label: 'Penggaris',
    note: 'Penggaris yang ditekan di tepi meja lalu dipetik akan bergetar cepat dan mengeluarkan bunyi.',
  },
];

// =========================================================================
// 22 CLICKABLE ANATOMICAL ORGANS (IPAS KELAS 5 SD FRIENDLY LANGUAGE)
// =========================================================================
export const ORGAN_DETAILS: Record<string, OrganDetail> = {
  // --- MATA (7 STRUKTUR UTAMA KELAS 5 + 4 PENDUKUNG) ---
  kornea: {
    id: 'kornea',
    organGroup: 'mata',
    subGroup: 'Bagian Utama Mata',
    isCoreGrade5: true,
    name: 'Kornea',
    medicalName: 'Selaput Bening Depan Mata',
    location: 'Lapisan bening melengkung di bagian paling depan bola mata.',
    functionText: 'Melindungi mata bagian dalam dan membantu membelokkan cahaya yang masuk.',
    howItWorks:
      'Seperti kaca jendela bening yang melengkung, kornea meneruskan sekaligus mengarahkan cahaya agar masuk rapi ke dalam mata.',
    funFact:
      'Kornea tidak memiliki pembuluh darah agar tetap bening seperti kaca. Oksigennya datang langsung dari udara dan air mata!',
    calloutPos: [0.34, 1.78, 0.94],
    camera: { position: [1.45, 1.75, 1.75], target: [0.34, 1.66, 0.88] },
  },
  iris: {
    id: 'iris',
    organGroup: 'mata',
    subGroup: 'Bagian Utama Mata',
    isCoreGrade5: true,
    name: 'Iris',
    medicalName: 'Selaput Pelangi',
    location: 'Bagian berbentuk cincin berwarna di belakang kornea yang mengelilingi pupil.',
    functionText: 'Mengatur besar kecilnya pupil agar cahaya yang masuk ke mata tidak terlalu silau atau terlalu gelap.',
    howItWorks:
      'Iris bekerja seperti tirai jendela otomatis: saat cahaya terang iris memperkecil pupil, saat redup iris memperbesar pupil.',
    funFact:
      'Iris memberi warna pada mata kita (cokelat, hitam, biru, atau hijau) dan polanya unik pada setiap orang!',
    calloutPos: [0.34, 1.77, 0.87],
    camera: { position: [1.38, 1.74, 1.68], target: [0.34, 1.66, 0.86] },
  },
  pupil: {
    id: 'pupil',
    organGroup: 'mata',
    subGroup: 'Bagian Utama Mata',
    isCoreGrade5: true,
    name: 'Pupil',
    medicalName: 'Lubang Masuk Cahaya',
    location: 'Lubang bulat gelap tepat di tengah-tengah iris.',
    functionText: 'Menjadi pintu tempat masuknya cahaya menuju bagian dalam mata.',
    howItWorks:
      'Ketika berada di tempat terang, pupil mengecil agar mata tidak silau. Saat berada di tempat redup, pupil membesar supaya lebih banyak cahaya masuk.',
    funFact:
      'Pupil tampak hitam bukan karena berupa benda hitam, melainkan karena pupil adalah lubang menuju bagian dalam mata yang gelap.',
    calloutPos: [0.34, 1.66, 0.92],
    camera: { position: [1.26, 1.7, 1.56], target: [0.34, 1.66, 0.86] },
  },
  lensa: {
    id: 'lensa',
    organGroup: 'mata',
    subGroup: 'Bagian Utama Mata',
    isCoreGrade5: true,
    name: 'Lensa Mata',
    medicalName: 'Lensa Bening Pemfokus',
    location: 'Tepat di belakang iris dan pupil.',
    functionText: 'Membantu memfokuskan cahaya agar bayangan benda jatuh tepat dan jelas pada retina.',
    howItWorks:
      'Lensa mata lentur dan bisa berubah bentuk: menebal/mencembung saat melihat benda dekat, dan menipis/memipih saat melihat benda jauh.',
    funFact:
      'Kemampuan lensa mata menebal dan menipis terjadi otomatis dalam sekejap saat kamu memindahkan pandangan dari buku ke papan tulis!',
    calloutPos: [0.34, 1.76, 0.81],
    camera: { position: [1.56, 1.74, 1.48], target: [0.34, 1.66, 0.81] },
  },
  sklera: {
    id: 'sklera',
    organGroup: 'mata',
    subGroup: 'Bagian Utama Mata',
    isCoreGrade5: true,
    name: 'Sklera',
    medicalName: 'Bagian Putih Mata',
    location: 'Lapisan luar berwarna putih yang membungkus hampir seluruh bola mata.',
    functionText: 'Melindungi bagian dalam mata dan menjaga bentuk bola mata tetap kokoh.',
    howItWorks:
      'Sklera yang kuat juga menjadi tempat menempelnya otot-otot mata agar kita bisa melirik ke kiri, kanan, atas, dan bawah.',
    funFact:
      'Bagian putih yang kamu lihat di cermin saat membuka mata adalah sklera!',
    calloutPos: [0.34, 1.84, 0.72],
    camera: { position: [1.75, 1.82, 1.62], target: [0.34, 1.66, 0.72] },
  },
  retina: {
    id: 'retina',
    organGroup: 'mata',
    subGroup: 'Bagian Utama Mata',
    isCoreGrade5: true,
    name: 'Retina',
    medicalName: 'Lapisan Peka Cahaya',
    location: 'Lapisan tipis di bagian belakang dalam bola mata.',
    functionText: 'Retina adalah lapisan di bagian belakang mata yang memiliki sel peka terhadap cahaya.',
    howItWorks:
      'Cahaya yang difokuskan lensa jatuh di retina. Sel-sel peka cahaya di retina lalu mengubah rangsangan cahaya menjadi sinyal listrik.',
    funFact:
      'Retina bekerja seperti layar bioskop sekaligus sensor kamera yang sangat canggih di dalam mata kita!',
    calloutPos: [0.34, 1.76, 0.56],
    camera: { position: [1.74, 1.74, 1.18], target: [0.34, 1.66, 0.56] },
  },
  saraf_optik: {
    id: 'saraf_optik',
    organGroup: 'mata',
    subGroup: 'Bagian Utama Mata',
    isCoreGrade5: true,
    name: 'Saraf Optik',
    medicalName: 'Kabel Sinyal Penglihatan',
    location: 'Terhubung dari bagian belakang bola mata menuju ke otak.',
    functionText: 'Saraf optik membawa sinyal dari mata menuju otak agar informasi penglihatan dapat diproses.',
    howItWorks:
      'Sinyal listrik dari retina melaju cepat melalui saraf optik ke otak, lalu otak menerjemahkannya sehingga kita mengenali benda, warna, dan gerakan.',
    funFact:
      'Di dalam saraf optik terdapat lebih dari satu juta serabut saraf tipis yang bekerja serentak setiap detik!',
    calloutPos: [0.22, 1.74, 0.16],
    camera: { position: [1.96, 1.88, 1.32], target: [0.24, 1.72, 0.16] },
  },
  aqueous_humor: {
    id: 'aqueous_humor',
    organGroup: 'mata',
    subGroup: 'Bagian Pendukung Mata',
    isCoreGrade5: false,
    name: 'Cairan Depan Mata',
    medicalName: 'Aqueous Humor',
    location: 'Ruang kecil di antara kornea dan lensa mata.',
    functionText: 'Menjaga bentuk bagian depan mata dan memberi nutrisi pada kornea serta lensa.',
    howItWorks:
      'Cairan bening ini mengalir lembut dan membantu meneruskan cahaya menuju lensa.',
    funFact: 'Cairan bening ini terus diperbarui oleh tubuh kita secara alami setiap hari.',
    calloutPos: [0.34, 1.68, 0.89],
    camera: { position: [1.42, 1.74, 1.64], target: [0.34, 1.66, 0.86] },
  },
  vitreous_humor: {
    id: 'vitreous_humor',
    organGroup: 'mata',
    subGroup: 'Bagian Pendukung Mata',
    isCoreGrade5: false,
    name: 'Cairan Dalam Mata',
    medicalName: 'Vitreous Humor',
    location: 'Mengisi ruang besar di antara lensa mata dan retina.',
    functionText: 'Menjaga bola mata tetap bulat penuh dan membantu cahaya melewati bagian dalam mata.',
    howItWorks:
      'Berbentuk gel sangat bening sehingga cahaya bisa melintas lurus dari lensa ke retina.',
    funFact: 'Sebagian besar cairan dalam bola mata ini tersusun dari air yang sangat jernih!',
    calloutPos: [0.34, 1.66, 0.68],
    camera: { position: [1.72, 1.76, 1.38], target: [0.34, 1.66, 0.68] },
  },
  fovea: {
    id: 'fovea',
    organGroup: 'mata',
    subGroup: 'Bagian Pendukung Mata',
    isCoreGrade5: false,
    name: 'Fovea (Bintik Kuning)',
    medicalName: 'Pusat Penglihatan Tajam',
    location: 'Titik kecil paling peka tepat di bagian tengah retina.',
    functionText: 'Membantu kita melihat huruf, wajah, dan warna dengan sangat tajam.',
    howItWorks:
      'Saat kamu membaca tulisan ini, bola matamu mengarahkan cahaya huruf agar tepat jatuh di fovea.',
    funFact: 'Meski ukurannya lebih kecil dari ujung jarum, fovea adalah tempat penglihatan paling jelas!',
    calloutPos: [0.34, 1.66, 0.56],
    camera: { position: [1.62, 1.72, 1.15], target: [0.34, 1.66, 0.56] },
  },
  koroid: {
    id: 'koroid',
    organGroup: 'mata',
    subGroup: 'Bagian Pendukung Mata',
    isCoreGrade5: false,
    name: 'Koroid',
    medicalName: 'Lapisan Pembuluh Darah Mata',
    location: 'Lapisan tengah berwarna gelap kemerahan di antara sklera dan retina.',
    functionText: 'Menyuplai makanan serta oksigen untuk retina dan menyerap cahaya berlebih.',
    howItWorks:
      'Warna gelap koroid membuat cahaya tidak memantul ke mana-mana di dalam mata sehingga gambar tetap jelas.',
    funFact: 'Cara kerja koroid mirip seperti bagian dalam kamera yang dicat gelap agar hasil foto jernih.',
    calloutPos: [0.34, 1.81, 0.66],
    camera: { position: [1.76, 1.8, 1.38], target: [0.34, 1.66, 0.66] },
  },

  // --- TELINGA (10 STRUKTUR UTAMA + 1 PENDUKUNG) ---
  daun_telinga: {
    id: 'daun_telinga',
    organGroup: 'telinga',
    subGroup: 'Telinga Luar',
    isCoreGrade5: true,
    name: 'Daun Telinga',
    medicalName: 'Pinna',
    location: 'Bagian telinga yang tampak di sisi kanan dan kiri kepala.',
    functionText: 'Menangkap gelombang bunyi dari sekitar dan mengarahkannya masuk ke saluran telinga.',
    howItWorks:
      'Lekukan daun telinga bekerja seperti corong alami untuk mengumpulkan suara dari berbagai arah.',
    funFact:
      'Coba letakkan tanganmu di belakang telinga saat mendengar suara pelan—suaranya terdengar lebih jelas karena "corongnya" makin lebar!',
    calloutPos: [0.96, 1.66, -0.04],
    camera: { position: [1.06, 1.7, -2.06], target: [0.86, 1.57, -0.04] },
  },
  saluran_telinga: {
    id: 'saluran_telinga',
    organGroup: 'telinga',
    subGroup: 'Telinga Luar',
    isCoreGrade5: true,
    name: 'Saluran Telinga',
    medicalName: 'Liang Telinga',
    location: 'Lorong penghubung antara daun telinga dengan gendang telinga.',
    functionText: 'Meneruskan gelombang bunyi menuju gendang telinga dan melindunginya dari debu.',
    howItWorks:
      'Gelombang bunyi merambat melalui udara di dalam saluran telinga sampai menyentuh gendang telinga.',
    funFact:
      'Saluran telinga memiliki rambut halus dan sedikit minyak alami untuk menahan debu agar tidak masuk terlalu dalam.',
    calloutPos: [0.79, 1.64, -0.04],
    camera: { position: [0.92, 1.67, -1.68], target: [0.78, 1.57, -0.04] },
  },
  gendang_telinga: {
    id: 'gendang_telinga',
    organGroup: 'telinga',
    subGroup: 'Telinga Tengah',
    isCoreGrade5: true,
    name: 'Gendang Telinga',
    medicalName: 'Membran Timpani',
    location: 'Selaput tipis elastis di ujung dalam saluran telinga.',
    functionText: 'Menerima gelombang bunyi lalu ikut bergetar dan meneruskannya ke tulang pendengaran.',
    howItWorks:
      'Seperti kulit drum yang sangat tipis, gendang telinga langsung bergetar lembut begitu terkena gelombang bunyi.',
    funFact:
      'Gendang telinga sangat tipis dan sensitif—karena itu kita tidak boleh memasukkan benda tajam atau keras ke telinga!',
    calloutPos: [0.72, 1.64, -0.04],
    camera: { position: [0.84, 1.66, -1.42], target: [0.72, 1.57, -0.04] },
  },
  maleus: {
    id: 'maleus',
    organGroup: 'telinga',
    subGroup: 'Telinga Tengah',
    isCoreGrade5: true,
    name: 'Tulang Martil',
    medicalName: 'Maleus',
    location: 'Tulang pendengaran pertama yang menempel pada gendang telinga.',
    functionText: 'Menerima getaran langsung dari gendang telinga lalu meneruskannya ke tulang landasan.',
    howItWorks:
      'Begitu gendang telinga bergetar, tulang martil ikut bergoyang seperti palu kecil untuk meneruskan gerakan.',
    funFact:
      'Tulang martil bersama landasan dan sanggurdi adalah tiga tulang paling kecil di seluruh tubuh manusia!',
    calloutPos: [0.695, 1.68, -0.04],
    camera: { position: [0.78, 1.68, -1.32], target: [0.68, 1.59, -0.04] },
  },
  inkus: {
    id: 'inkus',
    organGroup: 'telinga',
    subGroup: 'Telinga Tengah',
    isCoreGrade5: true,
    name: 'Tulang Landasan',
    medicalName: 'Inkus',
    location: 'Tulang pendengaran di tengah, di antara tulang martil dan sanggurdi.',
    functionText: 'Menghubungkan dan meneruskan getaran dari tulang martil ke tulang sanggurdi.',
    howItWorks:
      'Berperan sebagai pengungkit mungil yang membantu memperkuat getaran suara.',
    funFact: 'Bentuknya mirip landasan besi kecil milik pandai besi, sehingga dinamakan tulang landasan.',
    calloutPos: [0.665, 1.68, -0.04],
    camera: { position: [0.76, 1.68, -1.3], target: [0.66, 1.59, -0.04] },
  },
  stapes: {
    id: 'stapes',
    organGroup: 'telinga',
    subGroup: 'Telinga Tengah',
    isCoreGrade5: true,
    name: 'Tulang Sanggurdi',
    medicalName: 'Stapes',
    location: 'Tulang pendengaran ketiga yang terhubung ke pintu masuk koklea.',
    functionText: 'Meneruskan dan memperkuat getaran ke cairan di dalam koklea (telinga dalam).',
    howItWorks:
      'Bergerak maju-mundur seperti piston mini untuk menggerakkan cairan di dalam rumah siput.',
    funFact:
      'Tulang sanggurdi adalah tulang terkecil di tubuh manusia—ukurannya bahkan lebih kecil dari sebutir beras!',
    calloutPos: [0.625, 1.64, -0.04],
    camera: { position: [0.72, 1.67, -1.28], target: [0.62, 1.57, -0.04] },
  },
  koklea: {
    id: 'koklea',
    organGroup: 'telinga',
    subGroup: 'Telinga Dalam',
    isCoreGrade5: true,
    name: 'Koklea (Rumah Siput)',
    medicalName: 'Cochlea',
    location: 'Saluran melingkar seperti rumah siput di telinga dalam.',
    functionText:
      'Koklea atau rumah siput adalah bagian telinga dalam yang membantu mengubah getaran menjadi sinyal yang dikirim menuju otak.',
    howItWorks:
      'Di dalam koklea ada cairan dan sel rambut halus. Saat cairan bergerak, sel rambut bergoyang lalu mengubah gerakan menjadi sinyal listrik.',
    funFact:
      'Bagian awal spiral koklea peka terhadap suara nada tinggi, sedangkan bagian ujungnya peka terhadap suara nada rendah!',
    calloutPos: [0.51, 1.64, -0.02],
    camera: { position: [0.62, 1.66, -1.32], target: [0.52, 1.55, -0.03] },
  },
  kanalis_semisirkularis: {
    id: 'kanalis_semisirkularis',
    organGroup: 'telinga',
    subGroup: 'Telinga Dalam',
    isCoreGrade5: true,
    name: 'Saluran Setengah Lingkaran',
    medicalName: 'Kanalis Semisirkularis',
    location: 'Tiga saluran melengkung yang saling terhubung di atas vestibula.',
    functionText: 'Membantu menjaga keseimbangan tubuh saat kita berjalan, berlari, atau menoleh.',
    howItWorks:
      'Cairan di dalam tiga lengkungan ini ikut bergerak saat kepala miring atau berputar, lalu melaporkannya ke otak.',
    funFact: 'Setelah berputar-putar kita merasa pusing sebentar karena cairan di saluran ini masih ikut berputar!',
    calloutPos: [0.57, 1.72, -0.07],
    camera: { position: [0.68, 1.72, -1.38], target: [0.57, 1.62, -0.07] },
  },
  vestibula: {
    id: 'vestibula',
    organGroup: 'telinga',
    subGroup: 'Telinga Dalam',
    isCoreGrade5: true,
    name: 'Vestibula',
    medicalName: 'Ruang Keseimbangan',
    location: 'Ruang penghubung di antara koklea dan saluran setengah lingkaran.',
    functionText: 'Membantu tubuh merasakan posisi tegak, miring, dan gerakan maju-mundur.',
    howItWorks:
      'Bekerja sama dengan saluran setengah lingkaran sebagai sensor keseimbangan alami di dalam telinga.',
    funFact: 'Berkat vestibula, kamu tetap tahu mana arah atas dan bawah bahkan saat memejamkan mata!',
    calloutPos: [0.575, 1.64, -0.05],
    camera: { position: [0.68, 1.68, -1.34], target: [0.575, 1.58, -0.05] },
  },
  saraf_pendengaran: {
    id: 'saraf_pendengaran',
    organGroup: 'telinga',
    subGroup: 'Telinga Dalam',
    isCoreGrade5: true,
    name: 'Saraf Pendengaran',
    medicalName: 'Kabel Sinyal Pendengaran',
    location: 'Menghubungkan koklea di telinga dalam menuju bagian otak.',
    functionText: 'Saraf pendengaran membawa sinyal dari telinga dalam menuju otak.',
    howItWorks:
      'Sinyal listrik dari sel rambut di koklea dikirim cepat lewat saraf ini ke otak agar kita mengenali suara teman, musik, atau bel sekolah.',
    funFact:
      'Saraf pendengaran tetap aktif bahkan saat kita tidur agar kita bisa terbangun jika mendengar suara alarm atau panggilan!',
    calloutPos: [0.38, 1.72, -0.1],
    camera: { position: [0.52, 1.78, -1.68], target: [0.38, 1.64, -0.1] },
  },
  tuba_eustachius: {
    id: 'tuba_eustachius',
    organGroup: 'telinga',
    subGroup: 'Bagian Pendukung Telinga',
    isCoreGrade5: false,
    name: 'Saluran Eustachius',
    medicalName: 'Tuba Eustachius',
    location: 'Saluran kecil yang menghubungkan telinga tengah ke bagian belakang tenggorokan.',
    functionText: 'Menyeimbangkan tekanan udara di dalam dan di luar gendang telinga.',
    howItWorks:
      'Saat kita menelan atau menguap, saluran ini terbuka sebentar agar tekanan udara seimbang.',
    funFact: 'Itulah mengapa menelan ludah membantu telinga kembali nyaman saat naik ke daerah pegunungan!',
    calloutPos: [0.63, 1.44, 0.04],
    camera: { position: [0.74, 1.54, -1.52], target: [0.63, 1.44, 0.04] },
  },
};

export const EYE_ORGAN_LIST: OrganDetail[] = [
  'kornea',
  'iris',
  'pupil',
  'lensa',
  'sklera',
  'retina',
  'saraf_optik',
  'fovea',
  'koroid',
  'aqueous_humor',
  'vitreous_humor',
].map((id) => ORGAN_DETAILS[id]);

export const EAR_ORGAN_LIST: OrganDetail[] = [
  'daun_telinga',
  'saluran_telinga',
  'gendang_telinga',
  'maleus',
  'inkus',
  'stapes',
  'koklea',
  'kanalis_semisirkularis',
  'vestibula',
  'saraf_pendengaran',
  'tuba_eustachius',
].map((id) => ORGAN_DETAILS[id]);

// =========================================================================
// 6 TAHAP BELAJAR CARA KITA MELIHAT — KHUSUS IPAS KELAS 5 SD
// =========================================================================
export const VISION_STEPS: MechanismStep[] = [
  {
    id: 'eye-1',
    index: 1,
    title: 'Dari Mana Cahaya Berasal?',
    scientificTerm: 'Sumber Cahaya & Pemantulan',
    description:
      'Sebagian benda menghasilkan cahaya sendiri, seperti Matahari dan lampu. Benda lain dapat kita lihat karena memantulkan cahaya dari sumber cahaya.',
    highlightKey: 'source',
    calloutPos: [0.34, 1.88, 1.72],
    camera: {
      position: [2.42, 1.88, 2.55],
      target: [0.34, 1.66, 1.15],
    },
    glossaryTerms: [
      {
        term: 'Sumber Cahaya',
        medicalName: 'Benda Penghasil Cahaya',
        summary: 'Benda yang menghasilkan cahaya sendiri, seperti Matahari, lampu menyala, dan senter.',
      },
      {
        term: 'Pemantulan Cahaya',
        medicalName: 'Refleksi Cahaya',
        summary: 'Cahaya dari sumber cahaya mengenai benda lalu memantul masuk ke mata kita sehingga benda terlihat.',
      },
    ],
  },
  {
    id: 'eye-2',
    index: 2,
    title: 'Cahaya Masuk ke Mata',
    scientificTerm: 'Kornea (Bagian Depan Mata)',
    description:
      'Cahaya yang datang dari benda masuk ke mata melalui bagian depan mata. Kornea membantu membelokkan cahaya yang masuk.',
    highlightKey: 'kornea',
    organId: 'kornea',
    calloutPos: [0.34, 1.78, 0.94],
    camera: {
      position: [1.54, 1.76, 1.78],
      target: [0.34, 1.66, 0.88],
    },
    glossaryTerms: [
      {
        term: 'Kornea',
        medicalName: 'Selaput Bening Depan',
        summary: 'Lapisan bening melengkung di bagian depan mata yang melindungi mata dan membantu membelokkan cahaya.',
      },
    ],
  },
  {
    id: 'eye-3',
    index: 3,
    title: 'Pupil Mengatur Cahaya',
    scientificTerm: 'Iris & Pupil',
    description:
      'Pupil adalah bagian tempat cahaya masuk. Iris membantu mengatur besar kecilnya pupil. Ketika terang, pupil biasanya mengecil. Ketika redup, pupil biasanya membesar.',
    highlightKey: 'pupil',
    organId: 'pupil',
    calloutPos: [0.34, 1.77, 0.88],
    camera: {
      position: [1.32, 1.73, 1.6],
      target: [0.34, 1.66, 0.86],
    },
    glossaryTerms: [
      {
        term: 'Pupil',
        medicalName: 'Lubang Masuk Cahaya',
        summary: 'Lubang bulat gelap di tengah iris tempat masuknya cahaya ke dalam mata.',
      },
      {
        term: 'Iris',
        medicalName: 'Cincin Berwarna Mata',
        summary: 'Bagian berwarna di sekitar pupil yang membantu memperkecil atau memperbesar pupil.',
      },
    ],
  },
  {
    id: 'eye-4',
    index: 4,
    title: 'Lensa Memfokuskan Cahaya',
    scientificTerm: 'Lensa Mata',
    description:
      'Lensa mata membantu memfokuskan cahaya agar gambar dapat terbentuk dengan jelas pada retina. Lensa dapat berubah bentuk untuk membantu melihat objek yang dekat atau jauh.',
    highlightKey: 'lensa',
    organId: 'lensa',
    calloutPos: [0.34, 1.76, 0.81],
    camera: {
      position: [1.62, 1.74, 1.48],
      target: [0.34, 1.66, 0.78],
    },
    glossaryTerms: [
      {
        term: 'Lensa Mata',
        medicalName: 'Pemfokus Cahaya',
        summary: 'Bagian bening lentur di belakang pupil yang dapat mencembung atau memipih agar gambar terlihat jelas.',
      },
    ],
  },
  {
    id: 'eye-5',
    index: 5,
    title: 'Retina Menerima Cahaya',
    scientificTerm: 'Retina & Sel Peka Cahaya',
    description:
      'Retina berada di bagian belakang mata. Di retina terdapat sel-sel peka terhadap cahaya. Sel-sel ini membantu mengubah rangsangan cahaya menjadi sinyal listrik.',
    highlightKey: 'retina',
    organId: 'retina',
    calloutPos: [0.34, 1.75, 0.56],
    camera: {
      position: [1.74, 1.74, 1.18],
      target: [0.34, 1.66, 0.58],
    },
    glossaryTerms: [
      {
        term: 'Retina',
        medicalName: 'Lapisan Peka Cahaya',
        summary: 'Lapisan di bagian belakang mata yang memiliki sel peka cahaya untuk mengubah cahaya menjadi sinyal listrik.',
      },
    ],
  },
  {
    id: 'eye-6',
    index: 6,
    title: 'Informasi Dikirim ke Otak',
    scientificTerm: 'Saraf Optik → Otak',
    description:
      'Informasi dari retina diteruskan melalui saraf optik menuju otak. Otak mengolah informasi tersebut sehingga kita dapat mengenali benda, warna, bentuk, dan gerakan.',
    highlightKey: 'visual_cortex',
    organId: 'saraf_optik',
    calloutPos: [0.18, 1.88, -0.34],
    camera: {
      position: [2.15, 2.02, -0.95],
      target: [0.16, 1.78, -0.25],
    },
    glossaryTerms: [
      {
        term: 'Saraf Optik',
        medicalName: 'Jalur Sinyal Penglihatan',
        summary: 'Saraf optik membawa sinyal dari mata menuju otak agar informasi penglihatan dapat diproses.',
      },
      {
        term: 'Otak (Pusat Penglihatan)',
        medicalName: 'Pengolah Informasi Visual',
        summary: 'Otak menerjemahkan sinyal dari mata sehingga kita mengenali benda, warna, bentuk, dan gerakan.',
      },
    ],
  },
];

// =========================================================================
// 7 TAHAP BELAJAR CARA KITA MENDENGAR — KHUSUS IPAS KELAS 5 SD
// =========================================================================
export const HEARING_STEPS: MechanismStep[] = [
  {
    id: 'ear-1',
    index: 1,
    title: 'Bunyi Berasal dari Getaran',
    scientificTerm: 'Sumber Bunyi & Gelombang',
    description:
      'Bunyi berasal dari benda yang bergetar. Getaran tersebut dapat merambat melalui medium seperti udara, air, atau benda padat.',
    highlightKey: 'source_sound',
    calloutPos: [1.68, 1.72, -0.04],
    camera: {
      position: [1.34, 1.76, -2.78],
      target: [1.14, 1.59, -0.04],
    },
    glossaryTerms: [
      {
        term: 'Getaran',
        medicalName: 'Sumber Bunyi',
        summary: 'Gerakan bolak-balik suatu benda secara cepat yang menghasilkan bunyi.',
      },
      {
        term: 'Medium Perambatan',
        medicalName: 'Udara, Air, atau Benda Padat',
        summary: 'Zat perantara tempat gelombang bunyi merambat sampai ke telinga kita.',
      },
    ],
  },
  {
    id: 'ear-2',
    index: 2,
    title: 'Daun Telinga Menangkap Bunyi',
    scientificTerm: 'Telinga Luar (Daun Telinga)',
    description:
      'Daun telinga membantu menangkap bunyi dan mengarahkannya menuju saluran telinga.',
    highlightKey: 'daun_telinga',
    organId: 'daun_telinga',
    calloutPos: [0.96, 1.68, -0.04],
    camera: {
      position: [1.06, 1.7, -2.06],
      target: [0.88, 1.58, -0.04],
    },
    glossaryTerms: [
      {
        term: 'Daun Telinga',
        medicalName: 'Penangkap Gelombang Bunyi',
        summary: 'Bagian luar telinga berbentuk melengkung seperti corong untuk mengumpulkan suara.',
      },
    ],
  },
  {
    id: 'ear-3',
    index: 3,
    title: 'Bunyi Lewat Saluran Telinga',
    scientificTerm: 'Saluran Telinga',
    description:
      'Gelombang bunyi merambat melalui saluran telinga menuju gendang telinga.',
    highlightKey: 'saluran_telinga',
    organId: 'saluran_telinga',
    calloutPos: [0.79, 1.64, -0.04],
    camera: {
      position: [0.92, 1.67, -1.68],
      target: [0.78, 1.57, -0.04],
    },
    glossaryTerms: [
      {
        term: 'Saluran Telinga',
        medicalName: 'Jalan Masuk Bunyi',
        summary: 'Lorong penghubung yang mengalirkan gelombang bunyi dari daun telinga ke gendang telinga.',
      },
    ],
  },
  {
    id: 'ear-4',
    index: 4,
    title: 'Gendang Telinga Bergetar',
    scientificTerm: 'Gendang Telinga (Membran Timpani)',
    description:
      'Ketika gelombang bunyi mencapai gendang telinga, gendang telinga bergetar.',
    highlightKey: 'gendang_telinga',
    organId: 'gendang_telinga',
    calloutPos: [0.72, 1.64, -0.04],
    camera: {
      position: [0.84, 1.66, -1.42],
      target: [0.72, 1.57, -0.04],
    },
    glossaryTerms: [
      {
        term: 'Gendang Telinga',
        medicalName: 'Membran Timpani',
        summary: 'Selaput tipis elastis yang ikut bergetar saat terkena gelombang bunyi.',
      },
    ],
  },
  {
    id: 'ear-5',
    index: 5,
    title: 'Tulang Pendengaran Meneruskan',
    scientificTerm: 'Martil, Landasan, & Sanggurdi',
    description:
      'Tiga tulang kecil di telinga tengah membantu meneruskan dan memperkuat getaran menuju telinga dalam.',
    highlightKey: 'ossicles',
    organId: 'maleus',
    calloutPos: [0.665, 1.68, -0.04],
    camera: {
      position: [0.76, 1.68, -1.3],
      target: [0.66, 1.59, -0.04],
    },
    glossaryTerms: [
      {
        term: 'Tulang Pendengaran',
        medicalName: 'Martil, Landasan, Sanggurdi',
        summary: 'Tiga tulang terkecil di tubuh kita yang meneruskan dan memperkuat getaran dari gendang telinga ke koklea.',
      },
    ],
  },
  {
    id: 'ear-6',
    index: 6,
    title: 'Koklea Mengubah Getaran',
    scientificTerm: 'Koklea (Rumah Siput) & Sel Rambut',
    description:
      'Di dalam koklea terdapat sel rambut yang membantu mengubah gerakan menjadi sinyal listrik.',
    highlightKey: 'koklea',
    organId: 'koklea',
    calloutPos: [0.51, 1.64, -0.02],
    camera: {
      position: [0.62, 1.66, -1.32],
      target: [0.52, 1.56, -0.04],
    },
    glossaryTerms: [
      {
        term: 'Koklea (Rumah Siput)',
        medicalName: 'Cochlea',
        summary: 'Koklea atau rumah siput adalah bagian telinga dalam yang membantu mengubah getaran menjadi sinyal yang dikirim menuju otak.',
      },
      {
        term: 'Sel Rambut Halus',
        medicalName: 'Sensor Getaran di Koklea',
        summary: 'Sel sensor sangat kecil di dalam koklea yang bergoyang mengikuti cairan untuk menghasilkan sinyal listrik.',
      },
    ],
  },
  {
    id: 'ear-7',
    index: 7,
    title: 'Sinyal Dikirim ke Otak',
    scientificTerm: 'Saraf Pendengaran → Otak',
    description:
      'Sinyal dari telinga dalam diteruskan melalui saraf pendengaran menuju otak. Otak mengolah informasi tersebut sehingga kita dapat mengenali suara.',
    highlightKey: 'auditory_cortex',
    organId: 'saraf_pendengaran',
    calloutPos: [0.32, 1.82, -0.14],
    camera: {
      position: [0.54, 1.82, -1.85],
      target: [0.4, 1.66, -0.1],
    },
    glossaryTerms: [
      {
        term: 'Saraf Pendengaran',
        medicalName: 'Jalur Sinyal Pendengaran',
        summary: 'Saraf pendengaran membawa sinyal dari telinga dalam menuju otak.',
      },
      {
        term: 'Otak (Pusat Pendengaran)',
        medicalName: 'Pengolah Informasi Suara',
        summary: 'Otak menerjemahkan sinyal listrik sehingga kita bisa mengenali suara teman, musik, atau bel sekolah.',
      },
    ],
  },
];

export const VISION_FLOW_CHAIN = [
  'Objek',
  'Cahaya',
  'Mata',
  'Retina',
  'Saraf Optik',
  'Otak',
  'Kita mengenali objek',
];

export const HEARING_FLOW_CHAIN = [
  'Sumber bunyi',
  'Getaran',
  'Daun telinga',
  'Saluran telinga',
  'Gendang telinga',
  'Tulang pendengaran',
  'Koklea',
  'Saraf pendengaran',
  'Otak',
  'Kita mengenali bunyi',
];

export const COMPARISON_ROWS = [
  {
    aspect: 'Rangsangan yang Diterima',
    eye: 'Cahaya dari sumber cahaya atau pantulan dari benda.',
    ear: 'Bunyi yang berasal dari getaran benda dan merambat lewat udara.',
  },
  {
    aspect: 'Bagian Penerima Awal',
    eye: 'Kornea, pupil, dan lensa mengarahkan & memfokuskan cahaya.',
    ear: 'Daun telinga, saluran telinga, dan gendang telinga menangkap getaran.',
  },
  {
    aspect: 'Pengubah Jadi Sinyal Listrik',
    eye: 'Sel peka cahaya di retina.',
    ear: 'Sel rambut halus di dalam koklea (rumah siput).',
  },
  {
    aspect: 'Penghubung ke Otak',
    eye: 'Saraf optik membawa sinyal ke otak agar kita mengenali benda & warna.',
    ear: 'Saraf pendengaran membawa sinyal ke otak agar kita mengenali suara.',
  },
];

export interface TechnicalMechanismRef {
  id: string;
  organGroup: 'mata' | 'telinga';
  order: number;
  title: string;
  scientificTerm: string;
  relatedOrganIds: string[];
  keyParameters: string;
  summary: string;
  steps: string[];
  physicalPrinciple: string;
}

export const TECHNICAL_MECHANISM_REFERENCES: TechnicalMechanismRef[] = [
  {
    id: 'mata-pembiasan-kornea',
    organGroup: 'mata',
    order: 1,
    title: 'Pembiasan Kornea',
    scientificTerm: 'Corneal Refraction',
    relatedOrganIds: ['kornea', 'aqueous_humor'],
    keyParameters: 'Indeks bias n ≈ 1,376 • Daya bias ~40–43 dioptri (~70% total fokus)',
    summary:
      'Antarmuka udara–kornea merupakan bidang pembiasan terkuat pada mata karena perbedaan indeks bias yang besar antara udara (n ≈ 1,00) dan kornea (n ≈ 1,376).',
    steps: [
      'Berkas cahaya dari udara menembus lapisan air mata dan permukaan cembung kornea yang transparan serta avaskular.',
      'Lonjakan indeks bias memperlambat laju rambat cahaya sehingga sinar sejajar dibelokkan tajam menuju satu titik (konvergen).',
      'Sinar terbias diteruskan melewati bilik anterior berisi aqueous humor (n ≈ 1,336) menuju celah pupil tanpa hamburan berarti.',
    ],
    physicalPrinciple:
      'Hukum Snellius (n₁ sin θ₁ = n₂ sin θ₂): kelengkungan kornea bersifat tetap dan menyumbang sekitar 70% dari total daya fokus optik mata (~60 dioptri).',
  },
  {
    id: 'mata-akomodasi-lensa',
    organGroup: 'mata',
    order: 2,
    title: 'Akomodasi Lensa',
    scientificTerm: 'Crystalline Lens Accommodation',
    relatedOrganIds: ['lensa', 'iris', 'pupil', 'vitreous_humor'],
    keyParameters: 'Daya bias variabel ~15–20 dioptri • Indeks bias n ≈ 1,38–1,41',
    summary:
      'Lensa kristalina yang elastis mengubah ketebalan dan kelengkungannya secara dinamis agar titik fokus bayangan selalu jatuh tepat di retina untuk benda dekat maupun jauh.',
    steps: [
      'Objek dekat: otot siliaris berkontraksi sehingga ligamen zonula Zinn mengendur; lensa elastis mencembung untuk memperbesar daya bias.',
      'Objek jauh: otot siliaris relaksasi sehingga zonula Zinn menegang dan menarik tepi lensa; lensa memipih untuk mengurangi daya bias.',
      'Iris mengatur diameter pupil (miosis/midriasis) untuk mengontrol intensitas cahaya sekaligus menjaga ketajaman fokus (depth of field).',
    ],
    physicalPrinciple:
      'Persamaan lensa tipis (1/f = 1/s + 1/s′): perubahan jarak fokus lensa (f) mengompensasi perubahan jarak objek (s) agar jarak bayangan (s′) tetap tepat di retina.',
  },
  {
    id: 'mata-transduksi-retina',
    organGroup: 'mata',
    order: 3,
    title: 'Pengubahan Sinyal di Retina',
    scientificTerm: 'Retinal Phototransduction',
    relatedOrganIds: ['retina', 'fovea', 'koroid', 'saraf_optik'],
    keyParameters: '~120 juta sel batang & ~6 juta sel kerucut • CN II → Lobus Oksipital (V1)',
    summary:
      'Fototransduksi mengonversi energi foton cahaya tampak (380–740 nm) menjadi sinyal listrik saraf melalui reaksi fotokimia pada sel fotoreseptor retina.',
    steps: [
      'Bayangan nyata, terbalik, dan diperkecil jatuh pada lapisan retina dengan ketajaman tertinggi di fovea sentralis (padat sel kerucut).',
      'Foton diserap fotopigmen (rodopsin pada sel batang untuk cahaya redup; fotopsin S/M/L pada sel kerucut untuk warna), memicu hiperpolarisasi membran fotoreseptor.',
      'Perubahan potensial diteruskan ke sel bipolar dan sel ganglion hingga memicu potensial aksi di saraf optik (CN II) menuju korteks visual (lobus oksipital) untuk diinterpretasi tegak.',
    ],
    physicalPrinciple:
      'Konversi energi fotokimia → bioelektrik: amplifikasi enzimatik memungkinkan fotoreseptor merespons rangsangan mulai dari satu foton tunggal hingga cahaya terang.',
  },
  {
    id: 'telinga-membran-timpani',
    organGroup: 'telinga',
    order: 1,
    title: 'Getaran Membran Timpani',
    scientificTerm: 'Tympanic Membrane Vibration',
    relatedOrganIds: ['daun_telinga', 'saluran_telinga', 'gendang_telinga', 'tuba_eustachius'],
    keyParameters: 'Rentang dengar 20–20.000 Hz • Resonansi saluran ~2.500–4.000 Hz',
    summary:
      'Gelombang tekanan akustik udara yang dikumpulkan daun telinga dan diperkuat resonansi saluran telinga menggetarkan membran timpani secara elastis dan presisi.',
    steps: [
      'Zona rapatan (kompresi) udara mendorong selaput timpani ke dalam, sedangkan zona regangan (rarefaksi) menariknya kembali ke luar secara sinkron.',
      'Amplitudo getaran berbanding lurus dengan intensitas/kenyaringan bunyi (dB), sementara kecepatan getaran mengikuti frekuensi/tinggi nada (Hz).',
      'Tuba Eustachius menyamakan tekanan udara rongga telinga tengah dengan atmosfer agar selaput tetap lentur dan tidak tegang kaku.',
    ],
    physicalPrinciple:
      'Konversi gelombang akustik udara → energi kinetik mekanis pada membran tipis berbentuk kerucut dengan luas getar efektif sekitar 55 mm².',
  },
  {
    id: 'telinga-penguatan-osikula',
    organGroup: 'telinga',
    order: 2,
    title: 'Penguatan di Tulang Pendengaran',
    scientificTerm: 'Ossicular Impedance Matching',
    relatedOrganIds: ['maleus', 'inkus', 'stapes'],
    keyParameters: 'Penguatan tekanan ~20–22× (+26–28 dB) • Rasio luas ~17:1 & tuas ~1,3×',
    summary:
      'Rangkaian maleus, inkus, dan stapes berfungsi sebagai penguat mekanis sekaligus pencocok impedansi agar energi getaran udara efektif masuk ke cairan koklea yang jauh lebih rapat.',
    steps: [
      'Getaran pusat membran timpani menggerakkan maleus, diteruskan secara berantai melalui inkus menuju lempeng kaki stapes pada tingkap oval.',
      'Rasio luas membran timpani terhadap tingkap oval (~17:1) memusatkan gaya pada bidang jauh lebih kecil sehingga tekanan mekanis melonjak tajam (P = F/A).',
      'Efek tuas tulang maleus–inkus memberi tambahan penguatan gaya ~1,3×, menghasilkan penguatan tekanan total sekitar 20–22 kali lipat.',
    ],
    physicalPrinciple:
      'Pencocokan impedansi akustik (impedance matching): tanpa mekanisme osikula, lebih dari 99% energi gelombang bunyi udara akan terpantul oleh cairan telinga dalam.',
  },
  {
    id: 'telinga-transduksi-koklea',
    organGroup: 'telinga',
    order: 3,
    title: 'Transduksi di Koklea',
    scientificTerm: 'Cochlear Mechanotransduction & Tonotopy',
    relatedOrganIds: ['koklea', 'vestibula', 'kanalis_semisirkularis', 'saraf_pendengaran'],
    keyParameters: 'Pemetaan tonotopis 20 kHz (pangkal) → 20 Hz (puncak) • CN VIII → Lobus Temporal',
    summary:
      'Mekanotransduksi di Organ Corti mengubah gelombang tekanan hidrodinamik cairan koklea menjadi potensial aksi listrik yang terpetakan berdasarkan frekuensi suara.',
    steps: [
      'Gerakan piston stapes pada tingkap oval membentuk gelombang berjalan (traveling wave) di cairan perilimfe yang menggetarkan membran basilaris.',
      'Pemetaan tonotopis: pangkal membran basilaris yang sempit dan kaku beresonansi pada nada tinggi (~20 kHz), sedangkan ujung puncak (apeks) yang lebar dan lentur peka pada nada rendah (~20 Hz).',
      'Pergeseran membran melenturkan stereosilia sel rambut, membuka kanal ion K⁺ mekanosensitif, memicu depolarisasi, lalu mengirim impuls listrik via saraf pendengaran (CN VIII) ke lobus temporal.',
    ],
    physicalPrinciple:
      'Konversi mekanik–hidrodinamik → bioelektrik: defleksi stereosilia berskala nanometer mampu membuka kanal ion dalam hitungan mikrodetik.',
  },
];
