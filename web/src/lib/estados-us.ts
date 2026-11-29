// Estados y territorios de EE. UU.: sigla postal, nombre en inglés (como viene en las capas) y en castellano.
export const ESTADOS: Record<string, { en: string; es: string; padd: number }> = {
  AL: { en: "ALABAMA", es: "Alabama", padd: 3 }, AK: { en: "ALASKA", es: "Alaska", padd: 5 },
  AZ: { en: "ARIZONA", es: "Arizona", padd: 5 }, AR: { en: "ARKANSAS", es: "Arkansas", padd: 3 },
  CA: { en: "CALIFORNIA", es: "California", padd: 5 }, CO: { en: "COLORADO", es: "Colorado", padd: 4 },
  CT: { en: "CONNECTICUT", es: "Connecticut", padd: 1 }, DE: { en: "DELAWARE", es: "Delaware", padd: 1 },
  DC: { en: "DISTRICT OF COLUMBIA", es: "Distrito de Columbia", padd: 1 }, FL: { en: "FLORIDA", es: "Florida", padd: 1 },
  GA: { en: "GEORGIA", es: "Georgia", padd: 1 }, HI: { en: "HAWAII", es: "Hawái", padd: 5 },
  ID: { en: "IDAHO", es: "Idaho", padd: 4 }, IL: { en: "ILLINOIS", es: "Illinois", padd: 2 },
  IN: { en: "INDIANA", es: "Indiana", padd: 2 }, IA: { en: "IOWA", es: "Iowa", padd: 2 },
  KS: { en: "KANSAS", es: "Kansas", padd: 2 }, KY: { en: "KENTUCKY", es: "Kentucky", padd: 2 },
  LA: { en: "LOUISIANA", es: "Luisiana", padd: 3 }, ME: { en: "MAINE", es: "Maine", padd: 1 },
  MD: { en: "MARYLAND", es: "Maryland", padd: 1 }, MA: { en: "MASSACHUSETTS", es: "Massachusetts", padd: 1 },
  MI: { en: "MICHIGAN", es: "Míchigan", padd: 2 }, MN: { en: "MINNESOTA", es: "Minnesota", padd: 2 },
  MS: { en: "MISSISSIPPI", es: "Misisipi", padd: 3 }, MO: { en: "MISSOURI", es: "Misuri", padd: 2 },
  MT: { en: "MONTANA", es: "Montana", padd: 4 }, NE: { en: "NEBRASKA", es: "Nebraska", padd: 2 },
  NV: { en: "NEVADA", es: "Nevada", padd: 5 }, NH: { en: "NEW HAMPSHIRE", es: "Nuevo Hampshire", padd: 1 },
  NJ: { en: "NEW JERSEY", es: "Nueva Jersey", padd: 1 }, NM: { en: "NEW MEXICO", es: "Nuevo México", padd: 3 },
  NY: { en: "NEW YORK", es: "Nueva York", padd: 1 }, NC: { en: "NORTH CAROLINA", es: "Carolina del Norte", padd: 1 },
  ND: { en: "NORTH DAKOTA", es: "Dakota del Norte", padd: 2 }, OH: { en: "OHIO", es: "Ohio", padd: 2 },
  OK: { en: "OKLAHOMA", es: "Oklahoma", padd: 2 }, OR: { en: "OREGON", es: "Oregón", padd: 5 },
  PA: { en: "PENNSYLVANIA", es: "Pensilvania", padd: 1 }, RI: { en: "RHODE ISLAND", es: "Rhode Island", padd: 1 },
  SC: { en: "SOUTH CAROLINA", es: "Carolina del Sur", padd: 1 }, SD: { en: "SOUTH DAKOTA", es: "Dakota del Sur", padd: 2 },
  TN: { en: "TENNESSEE", es: "Tennessee", padd: 2 }, TX: { en: "TEXAS", es: "Texas", padd: 3 },
  UT: { en: "UTAH", es: "Utah", padd: 4 }, VT: { en: "VERMONT", es: "Vermont", padd: 1 },
  VA: { en: "VIRGINIA", es: "Virginia", padd: 1 }, WA: { en: "WASHINGTON", es: "Washington", padd: 5 },
  WV: { en: "WEST VIRGINIA", es: "Virginia Occidental", padd: 1 }, WI: { en: "WISCONSIN", es: "Wisconsin", padd: 2 },
  WY: { en: "WYOMING", es: "Wyoming", padd: 4 },
  PR: { en: "PUERTO RICO", es: "Puerto Rico", padd: 6 }, VI: { en: "VIRGIN ISLANDS", es: "Islas Vírgenes", padd: 6 },
  GU: { en: "GUAM", es: "Guam", padd: 7 },
};

export const REGIONES_PADD: Record<number, string> = {
  1: "Costa Este", 2: "Medio Oeste", 3: "Costa del Golfo", 4: "Montañas", 5: "Costa Oeste", 6: "Puerto Rico e Islas Vírgenes", 7: "Guam",
};

export const siglaDe = (nombreEn: string) => Object.entries(ESTADOS).find(([, e]) => e.en === nombreEn.toUpperCase())?.[0];
