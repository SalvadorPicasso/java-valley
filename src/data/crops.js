// Registri data tanaman khas Indonesia (mudah ditambah untuk fitur berikutnya)
export const CROPS = {
  padi: {
    id: 'padi',
    name: 'Padi',
    seedId: 'seed_padi',
    harvestId: 'crop_padi',
    daysToGrow: 2,
    stages: 4,
    buyPrice: 2000,
    sellPrice: 6000,
    description: 'Tumbuh cepat, bahan pangan utama desa.',
  },
  cabai: {
    id: 'cabai',
    name: 'Cabai Rawit',
    seedId: 'seed_cabai',
    harvestId: 'crop_cabai',
    daysToGrow: 3,
    stages: 4,
    buyPrice: 3500,
    sellPrice: 11000,
    description: 'Pedas mantap, harga jual tinggi di warung.',
  },
  singkong: {
    id: 'singkong',
    name: 'Singkong',
    seedId: 'seed_singkong',
    harvestId: 'crop_singkong',
    daysToGrow: 3,
    stages: 4,
    buyPrice: 2500,
    sellPrice: 8000,
    description: 'Tahan banting, umbi favorit warga.',
  },
  jagung: {
    id: 'jagung',
    name: 'Jagung',
    seedId: 'seed_jagung',
    harvestId: 'crop_jagung',
    daysToGrow: 4,
    stages: 4,
    buyPrice: 4000,
    sellPrice: 14500,
    description: 'Panen melimpah dengan nilai jual besar.',
  },
};

export const CROP_LIST = Object.values(CROPS);

export function getCropStage(cropData) {
  const def = CROPS[cropData.id];
  if (!def) return 0;
  if (cropData.daysGrown >= def.daysToGrow) return def.stages - 1;
  const ratio = cropData.daysGrown / def.daysToGrow;
  return Math.min(def.stages - 2, Math.floor(ratio * (def.stages - 1)));
}

export function isCropMature(cropData) {
  const def = CROPS[cropData.id];
  if (!def) return false;
  return cropData.daysGrown >= def.daysToGrow;
}
