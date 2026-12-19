import { describe, it, expect } from 'vitest';
import {
  INITIAL_ASSISTANT_ANSWERS,
  buildAppliancesFromAnswers,
  buildDirectKwhAppliance,
  generateBillExplanation,
} from '../assistantHelpers';
import { calculateBill } from '../calculator';
import { COUNTRIES } from '../../data/countries';

describe('Interactive Energy Assistant Helpers', () => {
  const tunisia = COUNTRIES.find((c) => c.code === 'TN')!;
  const algeria = COUNTRIES.find((c) => c.code === 'DZ')!;
  const morocco = COUNTRIES.find((c) => c.code === 'MA')!;
  const libya = COUNTRIES.find((c) => c.code === 'LY')!;

  it('builds calibrated direct kWh appliance matching exact monthly target', () => {
    const apps = buildDirectKwhAppliance(250);
    const bill = calculateBill(apps, tunisia);
    expect(bill.totalMonthlyKwh).toBeCloseTo(250, 1);
    expect(bill.appliedRatePerKwh).toBe(0.218);
  });

  it('builds realistic home appliances from guided answers', () => {
    const apps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      acPreset: 'single_inverter',
      acCount: 1,
      acHoursPerDay: 6,
      acIsInverter: true,
      fridgePreset: 'standard',
      washerPreset: 'eco_cold',
      waterHeaterPreset: 'light',
      homeBasicsPreset: 'medium',
    });

    const bill = calculateBill(apps, morocco);
    expect(bill.totalMonthlyKwh).toBeGreaterThan(150);
    expect(bill.totalCostMonthly).toBeGreaterThan(0);
    expect(bill.applianceBreakdown.filter((a) => a.monthlyKwh > 0).length).toBeGreaterThanOrEqual(5);
  });

  it('disables electricity appliances when scope is gas-only', () => {
    const apps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'gas',
      acPreset: 'single_standard',
      fridgePreset: 'standard',
    });

    const bill = calculateBill(apps, algeria, 40, 0, 0);
    expect(bill.totalMonthlyKwh).toBe(0);
    expect(bill.totalCostMonthly).toBe(0);
    expect(bill.gasCalculation?.totalCostMonthly).toBeGreaterThan(0);
  });

  it('generates plain-language bill explanations for all 4 countries', () => {
    const apps = buildDirectKwhAppliance(180);

    const tnExplanations = generateBillExplanation(calculateBill(apps, tunisia, 20), tunisia, true, 'both');
    expect(tnExplanations.length).toBeGreaterThanOrEqual(3);
    expect(tnExplanations[0].title).toContain('STEG');

    const dzExplanations = generateBillExplanation(calculateBill(apps, algeria, 40), algeria, true, 'both');
    expect(dzExplanations.length).toBeGreaterThanOrEqual(3);
    expect(dzExplanations[0].title).toContain('54M');

    const maExplanations = generateBillExplanation(calculateBill(apps, morocco, 0, 2, 0), morocco, true, 'both');
    expect(maExplanations.length).toBeGreaterThanOrEqual(2);
    expect(maExplanations[0].title).toContain('ONEE');

    const lyExplanations = generateBillExplanation(calculateBill(apps, libya, 0, 2, 0), libya, true, 'both');
    expect(lyExplanations.length).toBeGreaterThanOrEqual(2);
    expect(lyExplanations[0].title).toContain('92');
  });

  it('respects granular fridge, washer, water heater, and kitchen parameters in bill calculation', () => {
    const efficientApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      fridgePreset: 'standard',
      fridgeWatts: 200,
      fridgeEnergyClass: 'A+++',
      fridgeDutyCycle: 0.28,
      freezerCount: 0,
      washerPreset: 'eco_cold',
      washerWashTemp: 'cold',
      washerCyclesPerWeek: 2,
      waterHeaterPreset: 'light',
      waterHeaterWatts: 1200,
      waterHeaterHoursPerDay: 1,
      lightingWatts: 60,
      tvCount: 1,
      hasKettleMicrowave: false,
      hasElectricOven: false,
    });

    const heavyApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      fridgePreset: 'with_freezer',
      fridgeWatts: 350,
      fridgeEnergyClass: 'C',
      fridgeDutyCycle: 0.45,
      freezerCount: 1,
      washerPreset: 'heavy_60',
      washerWashTemp: '90c',
      washerCyclesPerWeek: 6,
      waterHeaterPreset: 'heavy',
      waterHeaterWatts: 2500,
      waterHeaterHoursPerDay: 4,
      lightingWatts: 250,
      tvCount: 2,
      hasKettleMicrowave: true,
      kettleHoursPerDay: 1,
      hasElectricOven: true,
      ovenDaysPerWeek: 5,
      hasAirFryer: true,
      airFryerDaysPerWeek: 4,
    });

    const efficientBill = calculateBill(efficientApps, tunisia);
    const heavyBill = calculateBill(heavyApps, tunisia);

    expect(heavyBill.totalMonthlyKwh).toBeGreaterThan(efficientBill.totalMonthlyKwh * 3);
    expect(heavyApps.some((a) => a.id === 'assistant_freezer')).toBe(true);
    expect(heavyApps.some((a) => a.id === 'assistant_oven')).toBe(true);
    expect(heavyApps.some((a) => a.id === 'assistant_air_fryer')).toBe(true);
  });

  it('starts with 0 kWh before reaching home_basics when includeHomeBasics is false and matches AC impact when AC is enabled', () => {
    const initialEmptyApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: false,
    });
    const emptyBill = calculateBill(initialEmptyApps, tunisia);
    expect(emptyBill.totalMonthlyKwh).toBe(0);
    expect(emptyBill.totalCostMonthly).toBe(0);

    const acOnlyApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: false,
      acPreset: 'single_standard',
      acWatts: 1200,
      acHoursPerDay: 4,
      acIsInverter: false,
      acTempSetting: 24,
    });
    const acBill = calculateBill(acOnlyApps, tunisia);
    expect(acBill.totalMonthlyKwh).toBeCloseTo(146, 0);
    expect(acBill.appliedRatePerKwh).toBe(0.176);
  });

  it('produces realistic monthly consumption (< 230 kWh) for a calibrated summer home with Inverter AC 6h, Fridge, Washer, and Medium Basics', () => {
    const apps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: true,
      acPreset: 'single_inverter',
      acCount: 1,
      acBtu: 12000,
      acWatts: 1000,
      acHoursPerDay: 6,
      acIsInverter: true,
      fridgePreset: 'standard',
      fridgeWatts: 140,
      fridgeDutyCycle: 0.32,
      washerPreset: 'normal_40',
      washerCyclesPerWeek: 3,
      washerWashTemp: '40c',
      waterHeaterPreset: 'none',
      homeBasicsPreset: 'medium',
      lightingWatts: 100,
      lightingHoursPerDay: 5,
      tvCount: 1,
      tvHoursPerDay: 4,
      hasWifiRouter: true,
      hasKettleMicrowave: true,
      kettleHoursPerDay: 0.25,
      hasIron: true,
      ironDaysPerWeek: 2,
    });

    const bill = calculateBill(apps, tunisia);
    expect(bill.totalMonthlyKwh).toBeGreaterThan(190);
    expect(bill.totalMonthlyKwh).toBeLessThan(230);
    // Should remain in Tunisia Tier 4 (201-300 kWh @ 218 millimes), NOT cross 300 kWh cliff
    expect(bill.appliedRatePerKwh).toBe(0.218);
  });

  it('keeps home_basics presets (light, medium, heavy) within realistic monthly kWh ranges', () => {
    const lightApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: true,
      homeBasicsPreset: 'light',
      lightingWatts: 30,
      lightingHoursPerDay: 4,
      tvCount: 1,
      tvHoursPerDay: 3,
      hasWifiRouter: true,
    });

    const mediumApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: true,
      homeBasicsPreset: 'medium',
      lightingWatts: 60,
      lightingHoursPerDay: 4,
      tvCount: 1,
      tvHoursPerDay: 4,
      hasWifiRouter: true,
      hasKettleMicrowave: true,
      kettleHoursPerDay: 0.17,
      hasIron: true,
      ironDaysPerWeek: 2,
    });

    const heavyApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: true,
      homeBasicsPreset: 'heavy',
      lightingWatts: 100,
      lightingHoursPerDay: 5,
      tvCount: 2,
      tvHoursPerDay: 4,
      hasWifiRouter: true,
      hasKettleMicrowave: true,
      kettleHoursPerDay: 0.25,
      hasElectricOven: true,
      ovenDaysPerWeek: 2,
      hasAirFryer: true,
      airFryerDaysPerWeek: 3,
      hasIron: true,
      ironDaysPerWeek: 2,
      hasComputer: true,
      computerHoursPerDay: 4,
    });

    const lightBill = calculateBill(lightApps, tunisia);
    const mediumBill = calculateBill(mediumApps, tunisia);
    const heavyBill = calculateBill(heavyApps, tunisia);

    expect(lightBill.totalMonthlyKwh).toBeGreaterThan(10);
    expect(lightBill.totalMonthlyKwh).toBeLessThan(22);

    expect(mediumBill.totalMonthlyKwh).toBeGreaterThan(22);
    expect(mediumBill.totalMonthlyKwh).toBeLessThan(38);

    expect(heavyBill.totalMonthlyKwh).toBeGreaterThan(55);
    expect(heavyBill.totalMonthlyKwh).toBeLessThan(85);
  });

  it('models winter electric space heater and AC heating mode accurately', () => {
    const spaceHeaterApps = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: false,
      acPreset: 'none',
      hasSpaceHeater: true,
      spaceHeaterType: 'oil_1500',
      spaceHeaterWatts: 1500,
      spaceHeaterDutyCycle: 0.65,
      spaceHeaterCount: 1,
      spaceHeaterHoursPerDay: 4,
      spaceHeaterDaysPerWeek: 7,
    });

    const heaterBill = calculateBill(spaceHeaterApps, tunisia);
    // 1500W * 0.65 * 4h * 30.416 / 1000 = ~118.6 kWh/mo
    expect(heaterBill.totalMonthlyKwh).toBeCloseTo(118.6, 0);
    expect(spaceHeaterApps.some((a) => a.category === 'heating' && a.enabled)).toBe(true);

    // AC in winter heating mode: 20°C reference, higher temp (23°C) consumes more (+21%)
    const acHeat20 = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: false,
      acPreset: 'single_inverter',
      acMode: 'heating',
      acWatts: 1000,
      acHoursPerDay: 4,
      acIsInverter: true,
      acTempSetting: 20,
    });
    const acHeat23 = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      scope: 'electricity',
      elecMethod: 'appliances',
      includeHomeBasics: false,
      acPreset: 'single_inverter',
      acMode: 'heating',
      acWatts: 1000,
      acHoursPerDay: 4,
      acIsInverter: true,
      acTempSetting: 23,
    });

    const bill20 = calculateBill(acHeat20, tunisia);
    const bill23 = calculateBill(acHeat23, tunisia);
    expect(bill23.totalMonthlyKwh).toBeGreaterThan(bill20.totalMonthlyKwh);
  });
});



