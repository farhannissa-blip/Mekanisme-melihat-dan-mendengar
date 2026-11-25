import type { AppMode } from './anatomyContent';

export type NarrationCategory = 'umum' | 'cahaya' | 'bunyi';

export interface NarrationSegment {
  id: string;
  category: NarrationCategory;
  orderLabel: string;
  title: string;
  targetMode: AppMode;
  stepIndex?: number;
  durationHint: string;
  bundledAudioUrl?: string;
  script: string;
}

export const NARRATION_SEGMENTS: NarrationSegment[] = [
  // =========================================================================
  // PEMBUKA & PERBANDINGAN
  // =========================================================================
  {
    id: 'intro-wajah',
    category: 'umum',
    orderLabel: '01 · Pembuka',
    title: 'Selamat Datang di Petualangan Cahaya dan Bunyi',
    targetMode: 'wajah',
    durationHint: '~14 detik',
    script:
      'Halo teman-teman kelas 5! Selamat datang di Petualangan Cahaya dan Bunyi. Bagaimana mata dan telinga membantu kita mengenal dunia? Putar kepala 3D ini, lalu ketuk mata atau telinga untuk mulai berpetualang!',
  },
  {
    id: 'intro-transparan',
    category: 'umum',
    orderLabel: '02 · Transparan',
    title: 'Melihat Bagian Dalam Kepala Manusia',
    targetMode: 'transparan',
    durationHint: '~12 detik',
    script:
      'Pada tampilan semi-transparan ini, kita bisa melihat letak mata di bagian depan, telinga di sisi samping, dan otak di dalam kepala. Mata dan telinga terhubung ke otak melalui saraf yang mengirim sinyal sangat cepat.',
  },
  {
    id: 'intro-perbandingan',
    category: 'umum',
    orderLabel: '03 · Bandingkan',
    title: 'Persamaan & Perbedaan Mata dan Telinga',
    targetMode: 'perbandingan',
    durationHint: '~17 detik',
    script:
      'Mata menerima cahaya lalu mengubahnya menjadi sinyal listrik di retina dan mengirimnya melalui saraf optik ke otak. Telinga menerima getaran bunyi lalu mengubahnya menjadi sinyal listrik di koklea dan mengirimnya melalui saraf pendengaran ke otak. Keduanya sama-sama bekerja sama dengan otak agar kita mengenal dunia!',
  },

  // =========================================================================
  // 6 TAHAP BELAJAR CARA KITA MELIHAT (IPAS KELAS 5 SD)
  // =========================================================================
  {
    id: 'eye-1',
    category: 'cahaya',
    orderLabel: 'Mata 1/6',
    title: 'Dari Mana Cahaya Berasal?',
    targetMode: 'cahaya',
    stepIndex: 0,
    durationHint: '~17 detik',
    bundledAudioUrl: '/assets/aistudio/eye_01_3a7341f5.wav',
    script:
      'Tahap pertama: dari mana cahaya berasal? Sebagian benda menghasilkan cahaya sendiri, seperti Matahari dan lampu. Benda lain seperti bunga atau buku dapat kita lihat karena memantulkan cahaya dari sumber cahaya menuju mata kita.',
  },
  {
    id: 'eye-2',
    category: 'cahaya',
    orderLabel: 'Mata 2/6',
    title: 'Cahaya Masuk ke Mata (Kornea)',
    targetMode: 'cahaya',
    stepIndex: 1,
    durationHint: '~13 detik',
    bundledAudioUrl: '/assets/aistudio/eye_02_4fb1f49a.wav',
    script:
      'Tahap kedua: cahaya masuk ke mata. Cahaya yang datang dari benda masuk melalui bagian paling depan mata. Kornea yang bening dan melengkung membantu membelokkan cahaya yang masuk.',
  },
  {
    id: 'eye-3',
    category: 'cahaya',
    orderLabel: 'Mata 3/6',
    title: 'Pupil Mengatur Cahaya yang Masuk',
    targetMode: 'cahaya',
    stepIndex: 2,
    durationHint: '~17 detik',
    bundledAudioUrl: '/assets/aistudio/eye_03_e3654f39.wav',
    script:
      'Tahap ketiga: pupil dan iris. Pupil adalah lubang tempat cahaya masuk, sedangkan iris membantu mengatur besar kecilnya pupil. Ketika lingkungan terang, pupil mengecil. Ketika lingkungan redup, pupil membesar.',
  },
  {
    id: 'eye-4',
    category: 'cahaya',
    orderLabel: 'Mata 4/6',
    title: 'Lensa Membantu Memfokuskan Cahaya',
    targetMode: 'cahaya',
    stepIndex: 3,
    durationHint: '~16 detik',
    bundledAudioUrl: '/assets/aistudio/eye_04_562e18f3.wav',
    script:
      'Tahap keempat: lensa mata. Lensa mata membantu memfokuskan cahaya agar gambar dapat terbentuk dengan jelas pada retina. Lensa dapat berubah bentuk menjadi lebih cembung untuk objek dekat dan lebih pipih untuk objek jauh.',
  },
  {
    id: 'eye-5',
    category: 'cahaya',
    orderLabel: 'Mata 5/6',
    title: 'Retina Menerima Rangsangan Cahaya',
    targetMode: 'cahaya',
    stepIndex: 4,
    durationHint: '~13 detik',
    bundledAudioUrl: '/assets/aistudio/eye_05_6dec135c.wav',
    script:
      'Tahap kelima: retina. Retina adalah lapisan di bagian belakang mata yang memiliki sel-sel peka terhadap cahaya. Sel-sel ini membantu mengubah rangsangan cahaya menjadi sinyal listrik.',
  },
  {
    id: 'eye-6',
    category: 'cahaya',
    orderLabel: 'Mata 6/6',
    title: 'Informasi Dikirim ke Otak',
    targetMode: 'cahaya',
    stepIndex: 5,
    durationHint: '~16 detik',
    bundledAudioUrl: '/assets/aistudio/eye_06_4954f977.wav',
    script:
      'Tahap keenam: saraf optik dan otak. Informasi dari retina diteruskan melalui saraf optik menuju otak. Otak mengolah informasi tersebut sehingga kita dapat mengenali benda, warna, bentuk, dan gerakan!',
  },

  // =========================================================================
  // 7 TAHAP BELAJAR CARA KITA MENDENGAR (IPAS KELAS 5 SD)
  // =========================================================================
  {
    id: 'ear-1',
    category: 'bunyi',
    orderLabel: 'Telinga 1/7',
    title: 'Bunyi Berasal dari Getaran',
    targetMode: 'bunyi',
    stepIndex: 0,
    durationHint: '~17 detik',
    bundledAudioUrl: '/assets/aistudio/ear_01_813d33c8.wav',
    script:
      'Tahap pertama: bunyi berasal dari benda yang bergetar, seperti lonceng, speaker, drum, atau penggaris yang dipetik. Getaran tersebut merambat melalui medium seperti udara, air, atau benda padat menuju telinga kita.',
  },
  {
    id: 'ear-2',
    category: 'bunyi',
    orderLabel: 'Telinga 2/7',
    title: 'Daun Telinga Menangkap Bunyi',
    targetMode: 'bunyi',
    stepIndex: 1,
    durationHint: '~10 detik',
    bundledAudioUrl: '/assets/aistudio/ear_02_f7d81db2.wav',
    script:
      'Tahap kedua: daun telinga. Bentuk daun telinga yang melengkung membantu menangkap gelombang bunyi dan mengarahkannya menuju saluran telinga.',
  },
  {
    id: 'ear-3',
    category: 'bunyi',
    orderLabel: 'Telinga 3/7',
    title: 'Bunyi Merambat Melalui Saluran Telinga',
    targetMode: 'bunyi',
    stepIndex: 2,
    durationHint: '~9 detik',
    bundledAudioUrl: '/assets/aistudio/ear_03_ed4d78b8.wav',
    script:
      'Tahap ketiga: saluran telinga. Gelombang bunyi merambat melewati saluran telinga menuju gendang telinga di bagian dalam.',
  },
  {
    id: 'ear-4',
    category: 'bunyi',
    orderLabel: 'Telinga 4/7',
    title: 'Gendang Telinga Bergetar',
    targetMode: 'bunyi',
    stepIndex: 3,
    durationHint: '~8 detik',
    bundledAudioUrl: '/assets/aistudio/ear_04_5968dcb1.wav',
    script:
      'Tahap keempat: gendang telinga. Ketika gelombang bunyi mencapai gendang telinga, selaput tipis ini ikut bergetar secara lembut.',
  },
  {
    id: 'ear-5',
    category: 'bunyi',
    orderLabel: 'Telinga 5/7',
    title: 'Tulang Pendengaran Meneruskan Getaran',
    targetMode: 'bunyi',
    stepIndex: 4,
    durationHint: '~14 detik',
    bundledAudioUrl: '/assets/aistudio/ear_05_5581358f.wav',
    script:
      'Tahap kelima: tiga tulang pendengaran, yaitu martil, landasan, dan sanggurdi. Tiga tulang kecil di telinga tengah ini membantu meneruskan dan memperkuat getaran menuju telinga dalam.',
  },
  {
    id: 'ear-6',
    category: 'bunyi',
    orderLabel: 'Telinga 6/7',
    title: 'Koklea Mengubah Getaran Menjadi Sinyal',
    targetMode: 'bunyi',
    stepIndex: 5,
    durationHint: '~12 detik',
    bundledAudioUrl: '/assets/aistudio/ear_06_fb3c7465.wav',
    script:
      'Tahap keenam: koklea atau rumah siput. Di dalam koklea terdapat cairan dan sel rambut halus yang membantu mengubah gerakan getaran menjadi sinyal listrik.',
  },
  {
    id: 'ear-7',
    category: 'bunyi',
    orderLabel: 'Telinga 7/7',
    title: 'Sinyal Dikirim ke Otak',
    targetMode: 'bunyi',
    stepIndex: 6,
    durationHint: '~14 detik',
    bundledAudioUrl: '/assets/aistudio/ear_07_35e864e0.wav',
    script:
      'Tahap ketujuh: saraf pendengaran dan otak. Sinyal dari telinga dalam diteruskan melalui saraf pendengaran menuju otak. Otak mengolah informasi tersebut sehingga kita dapat mengenali berbagai macam suara!',
  },
];

export const NARRATION_BY_ID: Record<string, NarrationSegment> = Object.fromEntries(
  NARRATION_SEGMENTS.map((seg) => [seg.id, seg])
);

export function getNarrationSegmentForState(
  mode: AppMode,
  activeStepIndex: number
): NarrationSegment | null {
  if (mode === 'cahaya') {
    return NARRATION_BY_ID[`eye-${activeStepIndex + 1}`] ?? NARRATION_BY_ID['eye-1'];
  }
  if (mode === 'bunyi') {
    return NARRATION_BY_ID[`ear-${activeStepIndex + 1}`] ?? NARRATION_BY_ID['ear-1'];
  }
  if (mode === 'perbandingan') return NARRATION_BY_ID['intro-perbandingan'];
  if (mode === 'transparan' || mode === 'jelajah') return NARRATION_BY_ID['intro-transparan'];
  if (mode === 'mata') return NARRATION_BY_ID['eye-2'];
  if (mode === 'telinga') return NARRATION_BY_ID['ear-2'];
  return NARRATION_BY_ID['intro-wajah'];
}

const ORGAN_TO_NARRATION_ID: Record<string, string> = {
  // Mata
  kornea: 'eye-2',
  aqueous_humor: 'eye-2',
  sklera: 'eye-2',
  pupil: 'eye-3',
  iris: 'eye-3',
  lensa: 'eye-4',
  vitreous_humor: 'eye-4',
  retina: 'eye-5',
  fovea: 'eye-5',
  koroid: 'eye-5',
  saraf_optik: 'eye-6',
  // Telinga
  daun_telinga: 'ear-2',
  saluran_telinga: 'ear-3',
  gendang_telinga: 'ear-4',
  tuba_eustachius: 'ear-4',
  maleus: 'ear-5',
  inkus: 'ear-5',
  stapes: 'ear-5',
  koklea: 'ear-6',
  vestibula: 'ear-6',
  kanalis_semisirkularis: 'ear-6',
  saraf_pendengaran: 'ear-7',
};

export function getNarrationSegmentForOrgan(organId: string): NarrationSegment | null {
  const segId = ORGAN_TO_NARRATION_ID[organId];
  return segId ? NARRATION_BY_ID[segId] ?? null : null;
}

export function buildFullScriptDocument(): string {
  const lines: string[] = [
    '====================================================================',
    'NASKAH VOICE OVER — PETUALANGAN CAHAYA DAN BUNYI (IPAS KELAS 5 SD)',
    'Bagaimana Mata dan Telinga Membantu Kita Mengenal Dunia?',
    '====================================================================',
    '',
    'Petunjuk Rekaman:',
    '- Baca dengan suara hangat, ceria, dan jelas untuk siswa kelas 5 SD.',
    '- Simpan rekaman per segmen (MP3/WAV/M4A) lalu upload pada tombol "Upload VO".',
    '',
  ];

  const groups: Array<{ title: string; cat: NarrationCategory }> = [
    { title: 'BAGIAN 1: PEMBUKA & PERBANDINGAN', cat: 'umum' },
    { title: 'BAGIAN 2: 6 TAHAP BELAJAR CARA KITA MELIHAT', cat: 'cahaya' },
    { title: 'BAGIAN 3: 7 TAHAP BELAJAR CARA KITA MENDENGAR', cat: 'bunyi' },
  ];

  for (const g of groups) {
    lines.push('--------------------------------------------------------------------');
    lines.push(g.title);
    lines.push('--------------------------------------------------------------------');
    lines.push('');
    for (const seg of NARRATION_SEGMENTS.filter((s) => s.category === g.cat)) {
      lines.push(`[${seg.id}] ${seg.orderLabel} — ${seg.title} (${seg.durationHint})`);
      lines.push(seg.script);
      lines.push('');
    }
  }

  return lines.join('\n');
}
