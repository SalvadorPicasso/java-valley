import { SHOP_BUY_IDS, SHOP_SELL_IDS } from './items.js';

// 6 Warga Desa ala Stardew Valley Wiki (Villagers + Friendship Hearts)
export const NPCS = {
  bu_sari: {
    id: 'bu_sari',
    name: 'Bu Sari',
    role: 'Pemilik Warung Desa',
    location: 'Desa Nusantara',
    title: 'Warung Bu Sari',
    portrait: 'npc_bu_sari',
    isShop: true,
    favorites: 'Cabai Rawit, Jagung',
    buyIds: SHOP_BUY_IDS,
    sellIds: SHOP_SELL_IDS,
    greetings: {
      morning: [
        'Sugeng enjang, Nak! Mau beli bibit buat sawah pagi ini?',
        'Pagi cerah buat nandur! Ada hasil panen yang mau dijual?',
      ],
      afternoon: [
        'Siang-siang begini enaknya ngopi ya. Butuh bibit apa, Nak?',
        'Lahan sudah disiram? Jangan lupa panen kalau sudah matang!',
      ],
      evening: [
        'Sore, Nak. Sebelum gelap, mau setor hasil panen dulu?',
        'Angin sore enak banget. Warung masih buka kalau butuh bibit.',
      ],
      night: [
        'Sudah malam loh, Nak. Habis belanja langsung istirahat di Joglo ya.',
        'Lampu warung masih nyala. Cepat jual hasil panenmu sebelum tidur!',
      ],
      rain: [
        'Wah hujan turun! Bagus buat sawah, tak perlu capek menyiram hari ini.',
        'Hujan berkah! Mampir berteduh dulu sambil beli bibit, Nak.',
      ],
    },
  },
  pak_darma: {
    id: 'pak_darma',
    name: 'Pak Darma',
    role: 'Sesepuh Petani',
    location: 'Rumah Kamu',
    title: 'Pak Darma',
    portrait: 'npc_pak_darma',
    isShop: false,
    favorites: 'Padi, Singkong',
    greetings: {
      morning: [
        'Selamat pagi! Rahasia panen melimpah itu sederhana: siram tiap pagi dan tidur sebelum larut malam.',
        'Lihat sawahmu makin subur. Padi tumbuh cepat, cocok untuk modal awal desa!',
      ],
      afternoon: [
        'Air sumur tidak pernah kering. Kalau gembor habis, ambil saja di Sumur Batu sebelah kanan.',
        'Cobalah jalan ke Desa Nusantara di timur untuk mengobrol dengan Bu Sari dan Mbah Tarno.',
      ],
      evening: [
        'Langit senja di atas Joglo selalu menenangkan. Jangan lupa istirahat kalau sudah malam.',
        'Menyiram saat cuaca hujan tidak perlu — langit sudah membantu kita.',
      ],
      night: [
        'Sudah malam, Nak. Masuk ke pintu Joglo supaya besok bangun segar dan tanaman tumbuh!',
      ],
      rain: [
        'Hujan seperti ini bikin tanah gembur dan tanaman otomatis tersiram. Istirahatlah lebih santai hari ini.',
      ],
    },
  },
  mbah_tarno: {
    id: 'mbah_tarno',
    name: 'Mbah Tarno',
    role: 'Pandai Besi',
    location: 'Desa Nusantara',
    title: 'Mbah Tarno',
    portrait: 'npc_mbah_tarno',
    isShop: false,
    favorites: 'Jagung, Bijih Besi',
    greetings: {
      morning: [
        'Cangkul yang bagus bikin pekerjaan sawah ringan! Suatu saat kubantu tempa cangkul tembaga untukmu.',
        'Di utara sana ada Tambang Gunung Merapi. Banyak bijih besi bagus menunggu di dalamnya!',
      ],
      afternoon: [
        'Kalau butuh alat lebih kuat nanti, bawa saja batu bijih dari lereng Merapi ke sini.',
        'Pohon beringin di alun-alun ini sudah berusia ratusan tahun, tempat terbaik berteduh siang.',
      ],
      evening: [
        'Api tungku makin hangat saat senja. Mampir saja kapan-kapan kalau butuh bantuan!',
      ],
      night: [
        'Bengkel sudah kututup malam ini. Hati-hati di jalan menuju rumahmu, Nak.',
      ],
      rain: [
        'Suara hujan cocok sekali buat mendinginkan besi panas. Semoga panenmu lebat musim ini!',
      ],
    },
  },
  raka: {
    id: 'raka',
    name: 'Raka',
    role: 'Nelayan Dermaga',
    location: 'Pantai Nelayan',
    title: 'Raka',
    portrait: 'npc_raka',
    isShop: false,
    favorites: 'Cabai Rawit, Ikan Segar',
    greetings: {
      morning: [
        'Ombak pagi tenang sekali! Cocok buat melaut atau bersantai di ujung dermaga.',
        'Perahu cadikku sudah siap. Kapan-kapan kita memancing ikan cakalang bareng ya!',
      ],
      afternoon: [
        'Angin laut dari selatan terasa segar sekali, kan? Lihat betapa jernihnya air di sekitar dermaga.',
        'Beda dengan di sawah, laut punya musim ikannya sendiri. Nanti akan kubuka toko pancing di sini!',
      ],
      evening: [
        'Pantai saat senja adalah pemandangan terbaik di Kepulauan Nusantara.',
      ],
      night: [
        'Lampu dermaga sudah menyala. Hati-hati melangkah di papan kayu yang lembap!',
      ],
      rain: [
        'Saat hujan, ikan biasanya berkumpul lebih dekat ke dermaga. Asyik sekali buat memancing nanti!',
      ],
    },
  },
  ayu: {
    id: 'ayu',
    name: 'Ayu',
    role: 'Penjaga Hutan & Candi',
    location: 'Hutan Hujan',
    title: 'Ayu',
    portrait: 'npc_ayu',
    isShop: false,
    favorites: 'Singkong, Bunga Kamboja',
    greetings: {
      morning: [
        'Air terjun ini tak pernah berhenti mengalir. Konon candi batu di sini dibangun oleh leluhur petani.',
        'Udara pagi di Hutan Hujan kaya wangi tanah basah dan dedaunan bambu.',
      ],
      afternoon: [
        'Banyak tanaman obat dan jamur liar tumbuh di balik rumpun bambu setelah hujan turun.',
        'Kalau kau menjaga alam sekitar desa, desa akan membalas dengan hasil panen yang berkah.',
      ],
      evening: [
        'Obor candi baru saja kunyalakan. Cahaya jingganya terlihat indah di antara pepohonan.',
      ],
      night: [
        'Hutan di malam hari terdengar penuh nyanyian jangkrik. Sebaiknya segera pulang ke Joglo ya.',
      ],
      rain: [
        'Rimba ini makin hidup saat hujan! Cobalah dengarkan gemericik air terjun lebih dekat.',
      ],
    },
  },
  bima: {
    id: 'bima',
    name: 'Bima',
    role: 'Penjaga Tambang Merapi',
    location: 'Gunung Merapi',
    title: 'Bima',
    portrait: 'npc_bima',
    isShop: false,
    favorites: 'Jagung, Cabai Rawit',
    greetings: {
      morning: [
        'Halo, petani muda! Aku berjaga di mulut Tambang Merapi. Rel lori ini mengarah ke urat bijih.',
        'Kalau lelah bekerja di sawah, kolam air panas di sisi barat lereng sangat nyaman untuk bersantai!',
      ],
      afternoon: [
        'Tanah vulkanik Merapi bikin seluruh sawah di bawah sana jadi super subur. Luar biasa, kan?',
        'Helm berlampu ini wajib dipakai saat masuk gua nanti. Keselamatan nomor satu!',
      ],
      evening: [
        'Puncak Merapi tampak berpijar indah saat langit mulai gelap. Obor tambang siap menyala.',
      ],
      night: [
        'Malam di pegunungan cukup dingin. Berendam sebentar lalu turun istirahat di desa ya.',
      ],
      rain: [
        'Hujan di gunung membawa kabut tebal, tapi uap kolam air panas justru makin hangat!',
      ],
    },
  },
};

export const NPC_LIST = Object.values(NPCS);

export function pickGreeting(npcId, { minute, weather, day }) {
  const npc = NPCS[npcId];
  if (!npc) return 'Halo!';
  let pool;
  if (weather === 'rain') {
    pool = npc.greetings.rain;
  } else if (minute < 11 * 60) {
    pool = npc.greetings.morning;
  } else if (minute < 16 * 60) {
    pool = npc.greetings.afternoon;
  } else if (minute < 19 * 60) {
    pool = npc.greetings.evening;
  } else {
    pool = npc.greetings.night;
  }
  return pool[(day + Math.floor(minute / 60)) % pool.length];
}
