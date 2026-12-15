export type EnergyCheck = {
  isEnergy: boolean;
  reason: string;
};

const HARD_ENERGY = [
  /\b(110|220|400|15|20|30)\s*kv\b/i,
  /\bgpz\b/i,
  /\bstacj[aei]\s+transformatorow/i,
  /\blini[aei]\s+(napowietrzn|kablow|wn|sn)/i,
  /\bskablowani/i,
  /\bmagazyn\w*\s+energi/i,
  /\bbess\b/i,
  /\bfotowolta|\bpv\b|\boze\b|\bodnawialn\w*\s+[zź]r[oó]d/i,
  /\bklast(er|ra)\s+energi/i,
  /\bkogenerac|\bciep[lł]own|\belektrociep[lł]own|\bkot[lł]\w*\s+elektrodow|\bakumulator\w*\s+ciep[lł]a/i,
  /\bbiometan|\bfermentacj\w*\s+bioodpad|\bitpo\b/i,
];

const NON_ENERGY_NOISE = [
  /obwa[lł]owa[nń]\s+rzeki|bezpiecze[nń]stw\w*\s+powodziow/i,
  /muzeum|wystaw[ay]\s+sta[lł]/i,
  /przej[sś]ci[ae]\s+graniczn|parametr[oó]w\s+autostrady|bezkolizyjn\w*\s+skrzy[zż]owani/i,
  /linii?\s+kolejow|po[lł][aą]czeni[ae]\s+kolejow|kolej\s*\+/i,
  /budynk[oó]w\s+mieszkaln\w*\s+wielorodzinn/i,
  /budynku\s+dydaktycznego/i,
];

export function classifyEnergyTender(title: string, buyer = ""): EnergyCheck {
  const text = `${title} ${buyer}`.trim();
  const hasHardEnergy = HARD_ENERGY.some((re) => re.test(text));
  const hasNoise = NON_ENERGY_NOISE.some((re) => re.test(text));

  if (hasNoise && !hasHardEnergy) {
    return { isEnergy: false, reason: "Poza energetyką (szum CPV)" };
  }
  if (hasHardEnergy) {
    return { isEnergy: true, reason: "Dopasowanie energetyczne" };
  }
  return { isEnergy: false, reason: "Brak jednoznacznych słów energetycznych" };
}
