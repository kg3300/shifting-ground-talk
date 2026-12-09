// The money side of the Prover, part 3 (22 Nov 2026). Sources and status: Data_Verification/04_income/README.md and crop_income_table.csv.
// q = district yield, quintals per acre (DES, Sangrur + Barnala, 5-year mean; paddy converted from milled rice at 67%, assumed).
// msp = support price, Rs per quintal (PIB: kharif 2026-27, rabi 2027-28; verified at the source).
// mm = irrigation, central estimate (paddy, maize, wheat: field studies, as in data.js; mustard and gram: PAU counts and field trials, estimates).
var CROPS = {
  paddy:   { name: "paddy",   q: 30.8, msp: 2441, mm: 1550 },
  maize:   { name: "maize",   q: 16.0, msp: 2410, mm: 250 },
  wheat:   { name: "wheat",   q: 20.7, msp: 2610, mm: 400 },
  mustard: { name: "mustard", q: 7.6,  msp: 6613, mm: 220 },   // mm estimated
  gram:    { name: "gram",    q: 6.2,  msp: 5958, mm: 175 },   // mm estimated; yield from 100-200 ha only (weak)
};
// What exists today, in Rs per 1,000 litres of groundwater, on Sunam's figures (see the README for how each is converted).
var BENCHMARKS = [
  { label: "Paid by the 2018 pilot Paani Bachao Paisa Kamao (Rs 4 per unit of power saved)", rs: 1.5, note: "estimate, 0.3–0.5 kWh per 1,000 L" },
  { label: "Punjab's incentive to leave paddy for maize (Rs 17,500 a hectare, about Rs 7,080 an acre)", rs: 3.8, note: "press, two reports agree; 2025 pilot incl. Sangrur" },
  { label: "What free farm power costs the state, per 1,000 L pumped", rs: 4.2, note: "press figures, to verify" },
  { label: "Needed, on profit, to move 30% of paddy to maize or cotton (IGIDR, Gupta & Mitra 2025: Rs 35,000 a hectare)", rs: 7.7, note: "corrected 2 Dec: was Rs 50,100 / 11.0, the arhar figure" },
];

// New levers (2 Dec, Krishna's choice). Both press-sourced; the primary documents can't be reached from this laptop (Krishna to download).
// C: Punjab's kharif maize incentive, Rs 17,500 per hectare moved from paddy (2025 pilot in 6 districts incl. Sangrur; 2026-27 in 16 districts at
//    the same rate: Babushahi 4 Jun 2025; PTI via ThePrint 3 May 2026). See Review3_Propose/MONEY_FIGURES_CHECK_2026-11-30.md.
// D: free farm power paid as cash. Rs 4.2 per 1,000 L pumped = the 2025-26 farm-power subsidy (Rs 9,992-10,413 crore, press) / 24.9 bcm pumped
//    for irrigation (press reports of the state's 2025 assessment): Rs 4.0-4.2. The farm gets today's subsidy as a fixed payment and pays for
//    the power it uses, so each 1,000 L not pumped is worth Rs 4.2 to it, at no extra cost to the state.
var MAIZE_INCENTIVE_HA = 17500;
var POWER_RS_PER_M3 = 4.2;
