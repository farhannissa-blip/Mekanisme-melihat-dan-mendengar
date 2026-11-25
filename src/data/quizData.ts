import type { AppMode } from './anatomyContent';

export type QuizQuestionType = 'mcq' | 'match' | 'order' | 'inspect3d';

export interface QuizMatchPair {
  id: string;
  organ: string;
  func: string;
}

export interface QuizQuestion {
  id: string;
  number: number;
  type: QuizQuestionType;
  topic: 'mata' | 'telinga' | 'otak';
  question: string;
  badgeLabel: string;
  // For mcq and inspect3d
  options?: string[];
  correctOptionIndex?: number;
  // For match
  matchPairs?: QuizMatchPair[];
  // For order
  orderItems?: string[]; // Correct order
  // Educational feedback & 3D jump helper
  hint: string;
  explanation: string;
  relatedMode: AppMode;
  relatedOrganId?: string;
  relatedStepIndex?: number;
}

export const IPAS_GRADE5_QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    number: 1,
    type: 'mcq',
    topic: 'mata',
    badgeLabel: 'Pilihan Ganda · Cahaya',
    question: 'Mengapa kita dapat melihat sebuah benda seperti buku atau bunga di sekitar kita?',
    options: [
      'Karena semua benda menghasilkan cahaya sendiri di dalam gelap',
      'Karena benda memantulkan cahaya dari sumber cahaya hingga masuk ke mata kita',
      'Karena mata kita memancarkan sinar ke arah benda tersebut',
      'Karena udara mendorong warna benda masuk ke mata',
    ],
    correctOptionIndex: 1,
    hint: 'Coba ingat Tahap 1: apakah buku bisa terlihat jika ruangan gelap gulita tanpa lampu?',
    explanation:
      'Benda yang bukan sumber cahaya dapat kita lihat karena memantulkan cahaya dari Matahari atau lampu hingga masuk ke mata kita.',
    relatedMode: 'cahaya',
    relatedStepIndex: 0,
  },
  {
    id: 'q2',
    number: 2,
    type: 'inspect3d',
    topic: 'mata',
    badgeLabel: 'Amati Model 3D · Mata',
    question:
      'Amati bagian berwarna berbentuk cincin pada mata 3D. Bagian mata manakah yang membantu mengatur besar kecilnya pupil?',
    options: ['Kornea', 'Iris', 'Sklera', 'Retina'],
    correctOptionIndex: 1,
    hint: 'Bagian ini berbentuk cincin berwarna di sekitar lubang pupil dan bekerja seperti tirai otomatis.',
    explanation:
      'Iris adalah cincin berwarna di sekeliling pupil yang berfungsi mengatur besar kecilnya pupil sesuai terang atau redupnya cahaya.',
    relatedMode: 'mata',
    relatedOrganId: 'iris',
  },
  {
    id: 'q3',
    number: 3,
    type: 'mcq',
    topic: 'mata',
    badgeLabel: 'Pilihan Ganda · Mata',
    question: 'Di bagian manakah cahaya diterima oleh sel-sel peka cahaya dan diubah menjadi sinyal listrik?',
    options: ['Retina di bagian belakang mata', 'Sklera di bagian luar mata', 'Kornea di bagian paling depan', 'Kelopak mata'],
    correctOptionIndex: 0,
    hint: 'Bagian ini berada di dinding paling belakang bola mata dan bekerja seperti layar penangkap gambar.',
    explanation:
      'Retina adalah lapisan di bagian belakang mata yang memiliki sel peka cahaya untuk mengubah rangsangan cahaya menjadi sinyal listrik.',
    relatedMode: 'mata',
    relatedOrganId: 'retina',
  },
  {
    id: 'q4',
    number: 4,
    type: 'mcq',
    topic: 'mata',
    badgeLabel: 'Pilihan Ganda · Saraf',
    question: 'Apa fungsi utama saraf optik dalam proses melihat?',
    options: [
      'Mengubah bentuk lensa mata saat melihat benda jauh',
      'Melindungi bagian depan bola mata dari debu',
      'Membawa sinyal penglihatan dari retina menuju otak',
      'Menghasilkan cahaya di dalam bola mata',
    ],
    correctOptionIndex: 2,
    hint: 'Saraf optik berbentuk seperti kabel yang menghubungkan bagian belakang mata langsung ke otak.',
    explanation:
      'Saraf optik membawa sinyal listrik dari mata menuju otak agar informasi penglihatan dapat diolah.',
    relatedMode: 'mata',
    relatedOrganId: 'saraf_optik',
  },
  {
    id: 'q5',
    number: 5,
    type: 'mcq',
    topic: 'mata',
    badgeLabel: 'Simulasi Cahaya · Pupil',
    question: 'Berdasarkan simulasi yang baru kamu lihat, apa yang terjadi pada pupil ketika kita berada di tempat yang sangat terang?',
    options: [
      'Pupil membesar agar cahaya makin banyak masuk',
      'Pupil mengecil agar cahaya yang masuk tidak terlalu silau',
      'Pupil berpindah ke belakang retina',
      'Pupil berhenti meneruskan cahaya sama sekali',
    ],
    correctOptionIndex: 1,
    hint: 'Saat sinar Matahari sangat terang, mata melindungi diri agar tidak silau. Apakah pintunya dibuka lebar atau diperkecil?',
    explanation:
      'Di lingkungan terang, iris membuat pupil mengecil supaya jumlah cahaya yang masuk ke mata tetap aman dan nyaman.',
    relatedMode: 'cahaya',
    relatedStepIndex: 2,
  },
  {
    id: 'q6',
    number: 6,
    type: 'order',
    topic: 'mata',
    badgeLabel: 'Susun Urutan · Proses Melihat',
    question: 'Susunlah urutan perjalanan cahaya dan informasi saat kita melihat benda dari awal sampai akhir!',
    orderItems: [
      'Cahaya dari benda masuk lewat kornea dan pupil',
      'Lensa mata memfokuskan cahaya',
      'Retina mengubah cahaya menjadi sinyal listrik',
      'Saraf optik membawa sinyal ke otak',
      'Otak mengenali benda, warna, dan bentuk',
    ],
    hint: 'Mulailah dari cahaya yang masuk bagian depan mata, lalu fokus di lensa, diterima retina, dikirim lewat saraf optik, sampai ke otak.',
    explanation:
      'Urutan proses melihat: Cahaya masuk lewat kornea & pupil → difokuskan lensa → diterima retina → dikirim saraf optik → diolah otak.',
    relatedMode: 'cahaya',
    relatedStepIndex: 5,
  },
  {
    id: 'q7',
    number: 7,
    type: 'mcq',
    topic: 'telinga',
    badgeLabel: 'Pilihan Ganda · Bunyi',
    question: 'Apa yang menyebabkan terjadinya bunyi pada lonceng, drum, atau penggaris yang dipetik?',
    options: [
      'Benda tersebut memantulkan cahaya Matahari',
      'Benda tersebut bergetar dan menggetarkan medium di sekitarnya',
      'Benda tersebut didinginkan di dalam ruangan',
      'Benda tersebut diam tanpa bergerak sedikit pun',
    ],
    correctOptionIndex: 1,
    hint: 'Coba pegang penggaris yang baru dipetik atau sentuh speaker pelan-pelan: apa yang terasa di jarimu?',
    explanation:
      'Bunyi berasal dari benda yang bergetar. Getaran itu merambat melalui udara, air, atau benda padat menuju telinga kita.',
    relatedMode: 'bunyi',
    relatedStepIndex: 0,
  },
  {
    id: 'q8',
    number: 8,
    type: 'inspect3d',
    topic: 'telinga',
    badgeLabel: 'Amati Model 3D · Telinga Luar',
    question: 'Lihat bagian luar telinga pada model 3D. Apa fungsi utama daun telinga?',
    options: [
      'Mengubah getaran menjadi sinyal listrik',
      'Menangkap gelombang bunyi dan mengarahkannya ke saluran telinga',
      'Memperkuat getaran menggunakan tiga tulang kecil',
      'Mengatur warna dan ketajaman cahaya',
    ],
    correctOptionIndex: 1,
    hint: 'Perhatikan bentuk daun telinga yang melengkung lebar di sisi kepala—mirip seperti corong!',
    explanation:
      'Daun telinga berfungsi menangkap bunyi dari lingkungan dan mengarahkannya masuk melalui saluran telinga.',
    relatedMode: 'telinga',
    relatedOrganId: 'daun_telinga',
  },
  {
    id: 'q9',
    number: 9,
    type: 'mcq',
    topic: 'telinga',
    badgeLabel: 'Pilihan Ganda · Telinga Tengah',
    question: 'Apa yang terjadi pada gendang telinga ketika gelombang bunyi sampai padanya?',
    options: [
      'Gendang telinga ikut bergetar lalu meneruskan getaran ke tulang pendengaran',
      'Gendang telinga memancarkan cahaya ke arah koklea',
      'Gendang telinga menghentikan semua suara agar tidak masuk',
      'Gendang telinga berubah menjadi warna gelap',
    ],
    correctOptionIndex: 0,
    hint: 'Namanya saja "gendang"—seperti kulit drum yang tipis saat terkena getaran udara!',
    explanation:
      'Ketika gelombang bunyi mencapai gendang telinga, selaput tipis ini bergetar dan meneruskan getaran ke tulang pendengaran.',
    relatedMode: 'telinga',
    relatedOrganId: 'gendang_telinga',
  },
  {
    id: 'q10',
    number: 10,
    type: 'mcq',
    topic: 'telinga',
    badgeLabel: 'Pilihan Ganda · Telinga Tengah',
    question: 'Tiga tulang kecil apa saja yang berada di telinga tengah dan berfungsi meneruskan serta memperkuat getaran?',
    options: [
      'Tulang dahi, tulang pipi, dan tulang rahang',
      'Tulang martil, tulang landasan, dan tulang sanggurdi',
      'Kornea, iris, dan lensa',
      'Koklea, retina, dan fovea',
    ],
    correctOptionIndex: 1,
    hint: 'Nama ketiga tulang ini diambil dari bentuk alat pandai besi dan pelana kuda: martil, ..., dan ...',
    explanation:
      'Tiga tulang pendengaran di telinga tengah adalah tulang martil, tulang landasan, dan tulang sanggurdi.',
    relatedMode: 'telinga',
    relatedOrganId: 'maleus',
  },
  {
    id: 'q11',
    number: 11,
    type: 'inspect3d',
    topic: 'telinga',
    badgeLabel: 'Amati Model 3D · Telinga Dalam',
    question: 'Amati organ berbentuk spiral seperti rumah siput di telinga dalam pada model 3D. Apa fungsi koklea (rumah siput)?',
    options: [
      'Menangkap gelombang bunyi di luar kepala',
      'Mengubah getaran menjadi sinyal listrik dengan bantuan sel rambut halus',
      'Melindungi bagian depan bola mata',
      'Menghasilkan gelombang cahaya di telinga tengah',
    ],
    correctOptionIndex: 1,
    hint: 'Di dalam spiral koklea ada cairan dan sel rambut halus yang sangat peka terhadap gerakan.',
    explanation:
      'Koklea (rumah siput) di telinga dalam memiliki sel rambut yang mengubah getaran menjadi sinyal listrik untuk dikirim ke otak.',
    relatedMode: 'telinga',
    relatedOrganId: 'koklea',
  },
  {
    id: 'q12',
    number: 12,
    type: 'match',
    topic: 'mata',
    badgeLabel: 'Cocokkan Organ & Fungsinya',
    question: 'Cocokkan setiap bagian mata dan telinga di sebelah kiri dengan fungsi sederhananya di sebelah kanan!',
    matchPairs: [
      { id: 'p1', organ: 'Lensa Mata', func: 'Memfokuskan cahaya agar bayangan jelas di retina' },
      { id: 'p2', organ: 'Saraf Pendengaran', func: 'Membawa sinyal bunyi dari koklea menuju otak' },
      { id: 'p3', organ: 'Gendang Telinga', func: 'Bergetar saat menerima gelombang bunyi' },
      { id: 'p4', organ: 'Retina', func: 'Memiliki sel peka cahaya di bagian belakang mata' },
    ],
    hint: 'Cocokkan satu per satu: lensa untuk memfokuskan, gendang untuk bergetar, retina di mata, dan saraf pendengaran membawa sinyal ke otak.',
    explanation:
      'Hebat! Kamu mengenali peran masing-masing organ utama mata dan telinga dengan tepat.',
    relatedMode: 'perbandingan',
  },
  {
    id: 'q13',
    number: 13,
    type: 'order',
    topic: 'telinga',
    badgeLabel: 'Susun Urutan · Proses Mendengar',
    question: 'Susunlah urutan perjalanan bunyi dari sumber getaran hingga kita mengenali suara di otak!',
    orderItems: [
      'Daun telinga menangkap gelombang bunyi',
      'Bunyi merambat lewat saluran telinga ke gendang telinga',
      'Tulang martil, landasan, dan sanggurdi meneruskan getaran',
      'Koklea mengubah getaran menjadi sinyal listrik',
      'Saraf pendengaran membawa sinyal ke otak',
    ],
    hint: 'Ikuti alur dari luar ke dalam: Daun telinga → Saluran & gendang telinga → Tiga tulang pendengaran → Koklea → Saraf pendengaran ke otak.',
    explanation:
      'Tepat sekali! Gelombang bunyi masuk lewat telinga luar, menggetarkan gendang dan tulang pendengaran, diubah di koklea, lalu dikirim saraf pendengaran ke otak.',
    relatedMode: 'bunyi',
    relatedStepIndex: 6,
  },
  {
    id: 'q14',
    number: 14,
    type: 'mcq',
    topic: 'telinga',
    badgeLabel: 'Simulasi Gelombang · Amplitudo & Frekuensi',
    question: 'Apa perbedaan antara amplitudo dan frekuensi pada gelombang bunyi?',
    options: [
      'Amplitudo dan frekuensi memiliki arti yang persis sama',
      'Amplitudo berkaitan dengan kuat-lemahnya bunyi, sedangkan frekuensi berkaitan dengan tinggi-rendahnya nada',
      'Amplitudo hanya ada pada cahaya, sedangkan frekuensi hanya ada pada air',
      'Frekuensi membuat suara keras, sedangkan amplitudo menentukan warna bunyi',
    ],
    correctOptionIndex: 1,
    hint: 'Ingat dua slider terpisah di simulasi bunyi: satu mengatur seberapa kuat/lemah, satu lagi mengatur jumlah getaran per detik (tinggi/rendah nada).',
    explanation:
      'Amplitudo berkaitan dengan kuat atau lemahnya bunyi, sedangkan frekuensi adalah banyaknya getaran dalam satu detik yang berkaitan dengan tinggi atau rendahnya nada.',
    relatedMode: 'bunyi',
    relatedStepIndex: 0,
  },
  {
    id: 'q15',
    number: 15,
    type: 'mcq',
    topic: 'otak',
    badgeLabel: 'Pilihan Ganda · Peran Otak',
    question: 'Apa persamaan peran otak dalam proses melihat dan mendengar (termasuk saat kita mengenali wajah dan suara teman)?',
    options: [
      'Otak menghasilkan cahaya dan getaran suara sendiri',
      'Otak mengolah sinyal listrik dari mata dan telinga sehingga kita dapat mengenali benda dan suara',
      'Otak hanya bekerja saat kita tidur di malam hari',
      'Otak menggantikan fungsi daun telinga dan kornea',
    ],
    correctOptionIndex: 1,
    hint: 'Ke mana ujung akhir dari saraf optik dan saraf pendengaran menuju?',
    explanation:
      'Baik mata maupun telinga mengubah rangsangan menjadi sinyal listrik lalu mengirimnya ke otak. Otaklah yang mengolah sinyal tersebut sehingga kita mengenali wajah, benda, dan suara teman!',
    relatedMode: 'perbandingan',
  },
];
