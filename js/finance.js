/* RE:FORM financial model. Planning assumptions only: no contract, sponsor or saving here is real.
   All amounts in EGP thousands. The same assumptions and formulas are used in the Excel workbook. */

export const SCENARIOS = {
  // Year 1 (base) follows the plan: 3 universities, about EGP 450K revenue, 270K costs, 180K profit (40%).
  // Years 2 and 3 are planning assumptions toward the long-term goal of 15–20 universities.
  conservative: { name: 'Conservative', newUnis: [2, 3, 5], setupPrice: 120, subPrice: 120, hubUnis: [0, 0, 0], hubPrice: 0, servicesPerUni: 0, sponsorship: [0, 0, 0], opex: [90, 200, 350] },
  base: { name: 'Base', newUnis: [3, 5, 8], setupPrice: 150, subPrice: 150, hubUnis: [0, 0, 0], hubPrice: 0, servicesPerUni: 0, sponsorship: [0, 0, 0], opex: [90, 240, 450] },
  optimistic: { name: 'Optimistic', newUnis: [4, 6, 10], setupPrice: 180, subPrice: 180, hubUnis: [0, 0, 0], hubPrice: 0, servicesPerUni: 0, sponsorship: [0, 0, 0], opex: [90, 280, 550] }
};
// Unit costs shared by every scenario
export const COSTS = { onboardCost: 30, deliveryCost: 30, hubCost: 0, servicesCostPct: 0.6, sponsorDeliveryPct: 0.4, pilotCost: 0 };
export const PILOT = [['Direct costs', 106], ['Indirect costs', 64], ['Reserve', 30]];
// Revenue allocation policy: share of TOTAL REVENUE budgeted to each area. "Profit & reserve" is the target
// operating result; the reserve is retained cash (not an expense) and the rest is distributable profit.
export const ALLOCATION = {
  conservative: { tech: 30, ops: 35, growth: 15, reserve: 10, profit: 10 },
  base: { tech: 27, ops: 33, growth: 17, reserve: 10, profit: 13 },
  optimistic: { tech: 25, ops: 30, growth: 20, reserve: 10, profit: 15 }
};

export function run(s, c = COSTS) {
  const years = [0, 1, 2].map(y => {
    const active = s.newUnis.slice(0, y + 1).reduce((a, n) => a + n, 0), fresh = s.newUnis[y], renew = active - fresh, hub = s.hubUnis[y];
    const r = { setup: fresh * s.setupPrice, subscription: renew * s.subPrice, hub: hub * s.hubPrice, services: active * s.servicesPerUni, sponsorship: s.sponsorship[y] };
    r.core = r.setup + r.subscription + r.hub + r.services; r.total = r.core + r.sponsorship;
    const k = { onboarding: fresh * c.onboardCost, delivery: active * c.deliveryCost, hubOps: hub * c.hubCost, services: r.services * c.servicesCostPct,
      sponsored: y === 0 ? c.pilotCost : r.sponsorship * c.sponsorDeliveryPct }; // year 1 sponsorship funds the pilot
    k.total = k.onboarding + k.delivery + k.hubOps + k.services + k.sponsored;
    const gross = r.total - k.total, opex = s.opex[y], op = gross - opex;
    const opNoSponsor = op - r.sponsorship + k.sponsored; // what is left if no sponsor signs (and sponsored work is not done)
    return { y: y + 1, active, fresh, renew, hub, r, k, gross, opex, op, margin: r.total ? op / r.total : 0, opNoSponsor };
  });
  let cum = 0; years.forEach(x => { cum += x.op; x.cum = cum; });
  const fundingNeed = Math.max(0, -Math.min(0, ...years.map(x => x.cum)));
  // Break-even in steady state: renewing universities needed to cover operating expenses, without setup fees or sponsorship.
  const hubShare = s.hubUnis[2] / Math.max(1, years[2].active);
  const perUni = s.subPrice - c.deliveryCost + s.servicesPerUni * (1 - c.servicesCostPct) + hubShare * (s.hubPrice - c.hubCost);
  const breakEvenUnis = Math.ceil(s.opex[2] / perUni);
  return { years, fundingNeed, perUni, breakEvenUnis };
}

// University value: kept separate from RE:FORM's profit.
export function universityValue(v) {
  const net = v.avoidedProcurement + v.avoidedWaste - v.fees - v.uniCosts - v.prepLogistics;
  const monthlyNeeded = (v.fees + v.uniCosts + v.prepLogistics - v.avoidedWaste) / 12;
  return { net, monthlyNeeded };
}
export const UNI_DEFAULTS = { avoidedProcurement: 0, avoidedWaste: 0, fees: 150, uniCosts: 60, prepLogistics: 30 };
