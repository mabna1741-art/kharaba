import { Appliance, BillCalculationResult, CountryProfile } from '../types';
import { DEFAULT_APPLIANCES } from '../data/appliances';

export type AssistantScope = 'electricity' | 'gas' | 'both';
export type ElectricityMethod = 'appliances' | 'direct_kwh';
export type AcPreset = 'none' | 'single_standard' | 'single_inverter' | 'multi_heavy';
export type FridgePreset = 'none' | 'standard' | 'large' | 'with_freezer';
export type WasherPreset = 'none' | 'eco_cold' | 'normal_40' | 'heavy_60';
export type WaterHeaterPreset = 'none' | 'light' | 'medium' | 'heavy';
export type HomeBasicsPreset = 'light' | 'medium' | 'heavy';

export type SpaceHeaterType = 'oil_1500' | 'oil_2000' | 'fan_1500' | 'halogen_1000' | 'heater_2500';

export interface AssistantAnswers {
  scope: AssistantScope | null;
  elecMethod: ElectricityMethod | null;
  directKwhMonthly: number;

  // 1. Air Conditioner & Winter Electric Heating parameters
  acPreset: AcPreset;
  acMode?: 'cooling' | 'heating';
  acCount: number;
  acBtu: number;
  acWatts: number;
  acHoursPerDay: number;
  acDaysPerWeek: number;
  acIsInverter: boolean;
  acTempSetting: number;

  // 1b. Winter Electric Space Heater (مدفأة كهربائية شتوية)
  hasSpaceHeater?: boolean;
  spaceHeaterType?: SpaceHeaterType;
  spaceHeaterWatts?: number;
  spaceHeaterDutyCycle?: number;
  spaceHeaterCount?: number;
  spaceHeaterHoursPerDay?: number;
  spaceHeaterDaysPerWeek?: number;

  // 2. Refrigerator & Freezer parameters
  fridgePreset: FridgePreset;
  fridgeCount: number;
  fridgeWatts: number;
  fridgeEnergyClass: 'A+++' | 'A++' | 'A+' | 'A' | 'B' | 'C';
  fridgeDutyCycle: number;
  freezerCount: number;

  // 3. Washing Machine parameters
  washerPreset: WasherPreset;
  washerWatts: number;
  washerWashTemp: 'cold' | '40c' | '60c' | '90c';
  washerCyclesPerWeek: number;
  washerHoursPerCycle: number;

  // 4. Water Heater parameters
  waterHeaterPreset: WaterHeaterPreset;
  waterHeaterCount: number;
  waterHeaterWatts: number;
  waterHeaterHoursPerDay: number;
  waterHeaterDaysPerWeek: number;

  // 5. Lighting, TV, Electronics & Kitchen parameters
  homeBasicsPreset: HomeBasicsPreset;
  lightingWatts: number;
  lightingHoursPerDay: number;
  tvCount: number;
  tvHoursPerDay: number;
  hasWifiRouter: boolean;
  hasKettleMicrowave: boolean;
  kettleHoursPerDay: number;
  hasElectricOven: boolean;
  ovenDaysPerWeek: number;
  hasAirFryer: boolean;
  airFryerDaysPerWeek: number;
  hasIron: boolean;
  ironDaysPerWeek: number;
  hasComputer: boolean;
  computerHoursPerDay: number;
  hasWaterPump: boolean;
  waterPumpHoursPerDay: number;
  includeHomeBasics?: boolean;
}

export const INITIAL_ASSISTANT_ANSWERS: AssistantAnswers = {
  scope: null,
  elecMethod: null,
  directKwhMonthly: 200,

  // AC & Winter Space Heater defaults
  acPreset: 'none',
  acMode: 'cooling',
  acCount: 1,
  acBtu: 12000,
  acWatts: 1000,
  acHoursPerDay: 4,
  acDaysPerWeek: 7,
  acIsInverter: false,
  acTempSetting: 24,

  hasSpaceHeater: false,
  spaceHeaterType: 'oil_1500',
  spaceHeaterWatts: 1500,
  spaceHeaterDutyCycle: 0.6,
  spaceHeaterCount: 1,
  spaceHeaterHoursPerDay: 3,
  spaceHeaterDaysPerWeek: 7,

  // Fridge defaults (modern 350L No-Frost A+ compressor ~140W nominal)
  fridgePreset: 'none',
  fridgeCount: 1,
  fridgeWatts: 140,
  fridgeEnergyClass: 'A+',
  fridgeDutyCycle: 0.32,
  freezerCount: 0,

  // Washer defaults
  washerPreset: 'none',
  washerWatts: 1800,
  washerWashTemp: '40c',
  washerCyclesPerWeek: 2,
  washerHoursPerCycle: 1.5,

  // Water Heater defaults
  waterHeaterPreset: 'none',
  waterHeaterCount: 1,
  waterHeaterWatts: 1500,
  waterHeaterHoursPerDay: 1,
  waterHeaterDaysPerWeek: 7,

  // Home Basics defaults
  homeBasicsPreset: 'light',
  lightingWatts: 60,
  lightingHoursPerDay: 4,
  tvCount: 1,
  tvHoursPerDay: 3,
  hasWifiRouter: true,
  hasKettleMicrowave: false,
  kettleHoursPerDay: 0.17,
  hasElectricOven: false,
  ovenDaysPerWeek: 2,
  hasAirFryer: false,
  airFryerDaysPerWeek: 3,
  hasIron: false,
  ironDaysPerWeek: 2,
  hasComputer: false,
  computerHoursPerDay: 4,
  hasWaterPump: false,
  waterPumpHoursPerDay: 0.5,
};

/**
 * Converts a target monthly kWh into a calibrated continuous Appliance entry
 * so the existing calculateBill() engine computes the exact official bill without
 * altering a single tariff rule.
 */
export function buildDirectKwhAppliance(monthlyKwh: number): Appliance[] {
  const safeKwh = Math.max(0, Number(monthlyKwh) || 0);
  if (safeKwh <= 0) {
    return DEFAULT_APPLIANCES.map((a) => ({ ...a, enabled: false }));
  }
  const dailyKwh = safeKwh / 30.416;
  const watts = (dailyKwh * 1000) / 24;

  return [
    {
      id: 'assistant_direct_meter',
      name: 'قراءة العداد / الاستهلاك المباشر',
      category: 'other',
      iconName: 'Zap',
      defaultWatts: Math.round(watts),
      watts,
      hoursPerDay: 24,
      daysPerWeek: 7,
      quantity: 1,
      enabled: true,
      customNote: `إدخال مباشر: ${Math.round(safeKwh)} ك.و.س شهرياً`,
    },
  ];
}

/**
 * Builds an accurate, editable Appliance[] array from the user's guided answers
 * so the existing calculateBill() and ApplianceCard UI remain 100% synced.
 */
export function buildAppliancesFromAnswers(answers: AssistantAnswers): Appliance[] {
  if (answers.scope === 'gas') {
    return DEFAULT_APPLIANCES.map((a) => ({ ...a, enabled: false }));
  }

  if (answers.elecMethod === 'direct_kwh') {
    return buildDirectKwhAppliance(answers.directKwhMonthly);
  }

  const list: Appliance[] = [];

  // 1. Air Conditioner (Cooling or Winter Heating)
  if (answers.acPreset !== 'none' && answers.acCount > 0) {
    const isHeatingMode = answers.acMode === 'heating';
    list.push({
      id: 'ac_living_room',
      name:
        answers.acCount > 1
          ? `مكيفات هواء ${isHeatingMode ? 'وضع تدفئة ' : ''}(${answers.acBtu.toLocaleString()} BTU)`
          : answers.acIsInverter
          ? `مكيف انفرتر ${isHeatingMode ? 'وضع تدفئة ' : ''}(${answers.acBtu.toLocaleString()} BTU)`
          : `مكيف هواء ${isHeatingMode ? 'وضع تدفئة ' : ''}(${answers.acBtu.toLocaleString()} BTU)`,
      category: 'cooling',
      iconName: 'AirVent',
      defaultWatts: answers.acWatts,
      watts: answers.acWatts,
      hoursPerDay: answers.acHoursPerDay,
      daysPerWeek: answers.acDaysPerWeek,
      quantity: Math.max(1, answers.acCount),
      enabled: true,
      isInverter: answers.acIsInverter,
      acMode: isHeatingMode ? 'heating' : 'cooling',
      acBtu: answers.acBtu,
      acTempSetting: answers.acTempSetting,
      customNote: `${answers.acBtu.toLocaleString()} BTU · ${isHeatingMode ? 'تدفئة شتوية' : 'تبريد'} · ${answers.acIsInverter ? 'انفرتر موفر' : 'عادي'} على ${answers.acTempSetting}°C`,
    });
  } else {
    list.push({ ...DEFAULT_APPLIANCES[0], enabled: false });
  }

  // 1b. Winter Electric Space Heater (شوفاج / مدفأة كهربائية شتوية)
  if (
    answers.hasSpaceHeater &&
    (answers.spaceHeaterCount ?? 1) > 0 &&
    (answers.spaceHeaterHoursPerDay ?? 0) > 0
  ) {
    const heaterType = answers.spaceHeaterType || 'oil_1500';
    const heaterWatts = answers.spaceHeaterWatts ?? 1500;
    const heaterDuty = answers.spaceHeaterDutyCycle ?? 0.6;
    const heaterCount = Math.max(1, answers.spaceHeaterCount ?? 1);
    const heaterHours = answers.spaceHeaterHoursPerDay ?? 3;
    const heaterDays = answers.spaceHeaterDaysPerWeek ?? 7;
    const hasThermostat = heaterDuty < 0.99;
    const savingPct = Math.round((1 - heaterDuty) * 100);

    const heaterLabels: Record<SpaceHeaterType, string> = {
      halogen_1000: `مدفأة هالوجين / كوارتز (${heaterWatts} واط)`,
      fan_1500: `دفاية مروحة / سيراميك (${heaterWatts} واط)`,
      oil_1500: `مدفأة زيتية / كهربائية (${heaterWatts} واط)`,
      oil_2000: `مدفأة كهربائية / زيتية (${heaterWatts} واط)`,
      heater_2500: `مدفأة كهربائية كبيرة (${heaterWatts} واط)`,
    };

    list.push({
      id: 'assistant_space_heater',
      name: heaterLabels[heaterType],
      category: 'heating',
      iconName: heaterType === 'fan_1500' ? 'Wind' : 'Flame',
      defaultWatts: heaterWatts,
      watts: heaterWatts,
      hoursPerDay: heaterHours,
      daysPerWeek: heaterDays,
      quantity: heaterCount,
      enabled: true,
      dutyCycle: heaterDuty,
      customNote: hasThermostat
        ? `${heaterHours} س/يوم · بترموستات (توفير ~${savingPct}%)`
        : `${heaterHours} س/يوم · تشغيل مستمر 100% (بدون ترموستات)`,
    });
  }

  // 2. Refrigeration & Freezer
  if (answers.fridgePreset !== 'none' && answers.fridgeCount > 0) {
    list.push({
      id: 'fridge_family',
      name: `ثلاجة منزلية (${answers.fridgeEnergyClass})`,
      category: 'refrigeration',
      iconName: 'Refrigerator',
      defaultWatts: answers.fridgeWatts,
      watts: answers.fridgeWatts,
      hoursPerDay: 24,
      daysPerWeek: 7,
      quantity: Math.max(1, answers.fridgeCount),
      enabled: true,
      dutyCycle: answers.fridgeDutyCycle,
      energyClass: answers.fridgeEnergyClass,
      customNote: `قدرة ${answers.fridgeWatts}W · فئة ${answers.fridgeEnergyClass} · تشغيل ضاغط ${Math.round(answers.fridgeDutyCycle * 100)}%`,
    });

    if (answers.freezerCount > 0) {
      list.push({
        id: 'assistant_freezer',
        name: 'فريزر ومجمد إضافي (ديب فريزر)',
        category: 'refrigeration',
        iconName: 'Snowflake',
        defaultWatts: 110,
        watts: 110,
        hoursPerDay: 24,
        daysPerWeek: 7,
        quantity: answers.freezerCount,
        enabled: true,
        dutyCycle: answers.fridgeDutyCycle,
        energyClass: answers.fridgeEnergyClass,
        customNote: `مجمد إضافي (${answers.freezerCount}) يعمل طوال اليوم`,
      });
    }
  } else {
    list.push({ ...DEFAULT_APPLIANCES[1], enabled: false });
  }

  // 3. Washing Machine (heating element works ~38% of cycle duration, rest is low-power drum spin)
  if (answers.washerPreset !== 'none' && answers.washerCyclesPerWeek > 0) {
    const tempLabel =
      answers.washerWashTemp === 'cold' ? 'ماء بارد 30°C' : answers.washerWashTemp;
    list.push({
      id: 'washing_machine',
      name: `غسالة ملابس أوتوماتيك (${tempLabel})`,
      category: 'laundry',
      iconName: 'Shirt',
      defaultWatts: answers.washerWatts,
      watts: answers.washerWatts,
      hoursPerDay: answers.washerHoursPerCycle,
      daysPerWeek: Math.min(7, Math.max(1, answers.washerCyclesPerWeek)),
      quantity: 1,
      enabled: true,
      dutyCycle: 0.38,
      washTemp: answers.washerWashTemp,
      customNote: `${answers.washerCyclesPerWeek} غسلات أسبوعياً · ${answers.washerHoursPerCycle} ساعة/غسلة`,
    });
  } else {
    list.push({ ...DEFAULT_APPLIANCES[2], enabled: false });
  }

  // 4. Water Heater (thermostat cycles ~60% during active heating window)
  if (answers.waterHeaterPreset !== 'none' && answers.waterHeaterCount > 0 && answers.waterHeaterHoursPerDay > 0) {
    list.push({
      id: 'water_heater',
      name: `سخان ماء كهربائي (${answers.waterHeaterWatts} واط)`,
      category: 'water_heating',
      iconName: 'Flame',
      defaultWatts: answers.waterHeaterWatts,
      watts: answers.waterHeaterWatts,
      hoursPerDay: answers.waterHeaterHoursPerDay,
      daysPerWeek: answers.waterHeaterDaysPerWeek,
      quantity: Math.max(1, answers.waterHeaterCount),
      enabled: true,
      dutyCycle: 0.6,
      customNote: `${answers.waterHeaterHoursPerDay} ساعة/يوم · ${answers.waterHeaterDaysPerWeek} أيام/أسبوع`,
    });
  } else {
    list.push({ ...DEFAULT_APPLIANCES[3], enabled: false });
  }

  // 5. Home Basics (Lighting, TV, Router & Optional Kitchen/Work Appliances)
  if (answers.includeHomeBasics !== false) {
    if (answers.tvCount > 0 && answers.tvHoursPerDay > 0) {
    list.push({
      id: 'smart_tv',
      name: 'تلفزيون ذكي + رسيفر',
      category: 'electronics',
      iconName: 'Tv',
      defaultWatts: 60,
      watts: 60,
      hoursPerDay: answers.tvHoursPerDay,
      daysPerWeek: 7,
      quantity: answers.tvCount,
      enabled: true,
      customNote: `${answers.tvHoursPerDay} ساعات يومياً`,
    });
  }

  if (answers.lightingWatts > 0 && answers.lightingHoursPerDay > 0) {
    list.push({
      id: 'home_lighting',
      name: `إنارة المنزل (${answers.lightingWatts} واط إجمالاً)`,
      category: 'lighting',
      iconName: 'Lightbulb',
      defaultWatts: answers.lightingWatts,
      watts: answers.lightingWatts,
      hoursPerDay: answers.lightingHoursPerDay,
      daysPerWeek: 7,
      quantity: 1,
      enabled: true,
      customNote: `${answers.lightingHoursPerDay} ساعات يومياً`,
    });
  }

  if (answers.hasWifiRouter) {
    list.push({
      id: 'assistant_router',
      name: 'راوتر واي فاي (Wi-Fi)',
      category: 'electronics',
      iconName: 'Wifi',
      defaultWatts: 7,
      watts: 7,
      hoursPerDay: 24,
      daysPerWeek: 7,
      quantity: 1,
      enabled: true,
      customNote: 'يعمل 24 ساعة يومياً (~7 واط)',
    });
  }

  if (answers.hasKettleMicrowave && answers.kettleHoursPerDay > 0) {
    list.push({
      id: 'assistant_kettle',
      name: 'غلاية كهربائية وميكروويف',
      category: 'kitchen',
      iconName: 'Coffee',
      defaultWatts: 1500,
      watts: 1500,
      hoursPerDay: answers.kettleHoursPerDay,
      daysPerWeek: 7,
      quantity: 1,
      enabled: true,
      dutyCycle: 0.8, // متوسط التشغيل الفعلي بين الميكروويف والغلاية (~1200 واط)
      customNote: `${Math.round(answers.kettleHoursPerDay * 60)} دقيقة يومياً`,
    });
  }

  if (answers.hasElectricOven && answers.ovenDaysPerWeek > 0) {
    list.push({
      id: 'assistant_oven',
      name: 'فرن كهربائي مدمج',
      category: 'kitchen',
      iconName: 'ChefHat',
      defaultWatts: 2200,
      watts: 2200,
      hoursPerDay: 0.75,
      daysPerWeek: answers.ovenDaysPerWeek,
      quantity: 1,
      enabled: true,
      dutyCycle: 0.55, // منظم الحرارة (الترموستات) يفصل دورياً بعد التسخين الأولي
      customNote: `${answers.ovenDaysPerWeek} مرات أسبوعياً (~45 دقيقة)`,
    });
  }

  if (answers.hasAirFryer && answers.airFryerDaysPerWeek > 0) {
    list.push({
      id: 'assistant_air_fryer',
      name: 'قلاية هوائية (Air Fryer)',
      category: 'kitchen',
      iconName: 'Flame',
      defaultWatts: 1600,
      watts: 1600,
      hoursPerDay: 0.4,
      daysPerWeek: answers.airFryerDaysPerWeek,
      quantity: 1,
      enabled: true,
      dutyCycle: 0.6, // تشغيل متقطع لعنصر التسخين عبر الترموستات (~25 دقيقة)
      customNote: `${answers.airFryerDaysPerWeek} مرات أسبوعياً`,
    });
  }

  if (answers.hasIron && answers.ironDaysPerWeek > 0) {
    list.push({
      id: 'assistant_iron',
      name: 'مكواة ملابس بالبخار',
      category: 'other',
      iconName: 'Sparkles',
      defaultWatts: 1800,
      watts: 1800,
      hoursPerDay: 0.5,
      daysPerWeek: answers.ironDaysPerWeek,
      quantity: 1,
      enabled: true,
      dutyCycle: 0.4, // سخان المكواة يفصل بمجرد بلوغ الحرارة المطلوبة (~40% تشغيل فعلي)
      customNote: `${answers.ironDaysPerWeek} مرات أسبوعياً (~30 دقيقة)`,
    });
  }

  if (answers.hasComputer && answers.computerHoursPerDay > 0) {
    list.push({
      id: 'assistant_computer',
      name: 'كمبيوتر مكتبي / لابتوب عمل',
      category: 'electronics',
      iconName: 'Monitor',
      defaultWatts: 180,
      watts: 180,
      hoursPerDay: answers.computerHoursPerDay,
      daysPerWeek: 5,
      quantity: 1,
      enabled: true,
      dutyCycle: 0.65, // متوسط السحب الفعلي (~117 واط لحاسوب وشاشة)
      customNote: `${answers.computerHoursPerDay} ساعات يومياً (5 أيام/أسبوع)`,
    });
  }

  if (answers.hasWaterPump && answers.waterPumpHoursPerDay > 0) {
    list.push({
      id: 'assistant_water_pump',
      name: 'مضخة ماء منزلية (موتور)',
      category: 'other',
      iconName: 'Droplets',
      defaultWatts: 500,
      watts: 500,
      hoursPerDay: answers.waterPumpHoursPerDay,
      daysPerWeek: 7,
      quantity: 1,
      enabled: true,
      customNote: `${Math.round(answers.waterPumpHoursPerDay * 60)} دقيقة يومياً`,
    });
  }
  }

  return list;
}

export interface BillExplanationSection {
  title: string;
  detail: string;
  highlight?: string;
}

/**
 * Generates plain-language, step-by-step Arabic explanations strictly from
 * the computed BillCalculationResult and CountryProfile.
 */
export function generateBillExplanation(
  calculation: BillCalculationResult,
  country: CountryProfile,
  isGasEnabled: boolean,
  scope: AssistantScope | null
): BillExplanationSection[] {
  const sections: BillExplanationSection[] = [];
  const d = country.decimalPlaces;
  const sym = country.currencySymbol;
  const isTunisia = country.code === 'TN' || country.specialRegime === 'TUNISIA_STEG_2026';
  const isAlgeria = country.code === 'DZ' || country.specialRegime === 'ALGERIA_SONELGAZ_2026';
  const isMorocco = country.code === 'MA' || country.specialRegime === 'MOROCCO_ONEE_2026';
  const isLibya = country.code === 'LY' || country.specialRegime === 'LIBYA_GECOL_2026';

  const hasElectricity = scope !== 'gas' && calculation.totalMonthlyKwh > 0;

  if (hasElectricity) {
    const monthlyKwh = Math.round(calculation.totalMonthlyKwh);

    if (isTunisia) {
      const rateMillimes = Math.round(calculation.appliedRatePerKwh * 1000);
      sections.push({
        title: '1. حساب ثمن استهلاك الكهرباء (نظام STEG غير التراكمي)',
        detail: `استهلاكك الشهري التقديري هو ${monthlyKwh} ك.و.س، وهو يقع ضمن ${calculation.currentTierName}. في تونس، تطبق الشركة التونسية للكهرباء والغاز سعر الشريحة الموحد (${rateMillimes} مليم) على كامل كمية الاستهلاك من الكيلوواط الأول، أي ${monthlyKwh} × ${calculation.appliedRatePerKwh.toFixed(3)} = ${calculation.energyCostMonthly.toFixed(d)} ${sym} شهرياً.`,
        highlight: `${calculation.energyCostMonthly.toFixed(d)} ${sym}`,
      });

      const feesList = [
        `معلوم القدرة (${country.meterKva || 5} kVA × 0.700): ${calculation.capacityFeeMonthly.toFixed(d)} ${sym}`,
        `معلوم الإذاعة والتلفزة (RTT): ${calculation.rttTaxMonthly.toFixed(d)} ${sym}`,
        `الأداء على القيمة المضافة (TVA): ${calculation.vatMonthly.toFixed(d)} ${sym}`,
      ];
      if (calculation.isEconomicExempt) {
        feesList.push('معفى من معلوم الجماعات المحلية (CL) وصندوق الانتقال (FTE) لأن الاستهلاك ≤ 100 ك.و.س');
      } else {
        feesList.push(`معلوم الجماعات (CL) + الانتقال الطاقي (FTE): ${(calculation.municipalTaxMonthly + calculation.transitionFundMonthly).toFixed(d)} ${sym}`);
      }
      const totalFees = calculation.totalCostMonthly - calculation.energyCostMonthly;
      sections.push({
        title: '2. المعاليم القارة والأداءات المضافة على الفاتورة',
        detail: feesList.join(' · ') + '.',
        highlight: `+${totalFees.toFixed(d)} ${sym}`,
      });

      sections.push({
        title: '3. الفاتورة الدورية التي تصلك كل شهرين (Bimestrielle)',
        detail: `تُصدر STEG الفاتورة كل شهرين بمضاعفة القيمة الشهرية (× 2)، لتكون فاتورة الكهرباء الدورية حوالي ${calculation.totalCostBimonthly.toFixed(d)} ${sym}.`,
        highlight: `${calculation.totalCostBimonthly.toFixed(d)} ${sym}`,
      });
    } else if (isAlgeria) {
      const quarterlyKwh = Math.round(calculation.totalMonthlyKwh * 3);
      const tierSummary = calculation.tierBreakdown
        .map(
          (t) =>
            `${t.tierName.split('(')[0].trim()}: ${(t.kwhInTier * 3).toFixed(0)} ك.و.س × ${t.ratePerKwh.toFixed(4)} دج`
        )
        .join(' + ');

      sections.push({
        title: '1. توزيع الاستهلاك الثلاثي على أشطر سونلغاز (كود 54M)',
        detail: `استهلاكك الشهري ${monthlyKwh} ك.و.س يعادل ${quarterlyKwh} ك.و.س خلال الثلاثي (3 أشهر). يتم تقسيمها تدريجياً على الأشطر: ${tierSummary}. بمعدل شهري للطاقة الصافية يساوي ${calculation.energyCostMonthly.toFixed(d)} ${sym}.`,
        highlight: `${(calculation.energyCostMonthly * 3).toFixed(d)} ${sym} / ثلاثي`,
      });

      const feesMonthly = calculation.totalCostMonthly - calculation.energyCostMonthly;
      sections.push({
        title: '2. الضرائب الثابتة والرسم على السكن (قانون المالية 2026)',
        detail: `تُضاف استطاعة الاشتراك (${country.meterKwPower || 6} kW × 4.37 دج/شهر)، وضريبة TVA (9% للشطرين 1 و2، و19% للشطرين 3 و4)، والرسم الثابت على السكن (${country.housingTaxQuarterly || 400} دج للثلاثي)، ودعم الطاقات المتجددة.`,
        highlight: `+${(feesMonthly * 3).toFixed(d)} ${sym} / ثلاثي`,
      });

      sections.push({
        title: '3. إجمالي فاتورة سونلغاز الربع سنوية (كل 3 أشهر)',
        detail: `مجموع فاتورة الكهرباء التي تدفعها كل 3 أشهر يبلغ ${calculation.totalCostQuarterly.toFixed(d)} ${sym} (بمتوسط ${calculation.totalCostMonthly.toFixed(d)} ${sym} شهرياً).`,
        highlight: `${calculation.totalCostQuarterly.toFixed(d)} ${sym}`,
      });
    } else if (isMorocco) {
      const isSelective = calculation.totalMonthlyKwh > 150;
      sections.push({
        title: isSelective
          ? '1. حساب الاستهلاك بنظام الفوترة الانتقائية (ONEE)'
          : '1. حساب الاستهلاك بنظام الفوترة التدريجية (ONEE)',
        detail: isSelective
          ? `بما أن استهلاكك (${monthlyKwh} ك.و.س) تجاوز حاجز 150 ك.و.س شهرياً، ينتقل ONEE للفوترة الانتقائية ويطبق سعر ${calculation.currentTierName} (${calculation.appliedRatePerKwh.toFixed(4)} د.م شامل 18% TVA) على كامل الكمية.`
          : `استهلاكك (${monthlyKwh} ك.و.س) بقي ضمن حدود 150 ك.و.س، لذا تستفيد من الفوترة التدريجية (أول 100 ك.و.س بسعر 0.9010 د.م وما تبقى بسعر 1.0732 د.م شامل 18% TVA).`,
        highlight: `${calculation.energyCostMonthly.toFixed(d)} ${sym}`,
      });

      sections.push({
        title: '2. الإتاوة الثابتة ورسم TPPAN',
        detail: `تُضاف الإتاوة الثابتة للعداد (${calculation.capacityFeeMonthly.toFixed(d)} ${sym} + 18% TVA = ${(calculation.capacityFeeMonthly + calculation.capacityVatMonthly).toFixed(d)} ${sym}) ورسم الترويج السمعي البصري TPPAN (${(calculation.tppanTaxMonthly || 0).toFixed(d)} ${sym}${monthlyKwh <= 100 ? ' - معفى ≤ 100 ك.و.س' : ''}).`,
        highlight: `+${(calculation.totalCostMonthly - calculation.energyCostMonthly).toFixed(d)} ${sym}`,
      });
    } else if (isLibya) {
      const dirhams = Math.round(calculation.appliedRatePerKwh * 1000);
      sections.push({
        title: '1. حساب الكهرباء حسب قرار مجلس الوزراء رقم 92 (GECOL)',
        detail: `استهلاكك الشهري هو ${monthlyKwh} ك.و.س، وتُطبق عليه تعرفة فئة "${calculation.currentTierName}" بسعر ثابت قدره ${dirhams} درهماً (${calculation.appliedRatePerKwh.toFixed(3)} د.ل) لكل كيلوواط ساعي = ${calculation.energyCostMonthly.toFixed(d)} ${sym}.`,
        highlight: `${calculation.energyCostMonthly.toFixed(d)} ${sym}`,
      });

      sections.push({
        title: '2. الرسوم الإدارية والدمغة والنظافة',
        detail: `تُضاف تكاليف الخدمة والكشف الإداري (${calculation.capacityFeeMonthly.toFixed(d)} د.ل) + رسم الدمغة المالية 1.5% (${(calculation.stampTaxMonthly || 0).toFixed(d)} د.ل) + رسوم النظافة المحلية (${(calculation.cleaningFeeMonthly || 0).toFixed(d)} د.ل)، دون ضريبة قيمة مضافة (0%).`,
        highlight: `+${(calculation.totalCostMonthly - calculation.energyCostMonthly).toFixed(d)} ${sym}`,
      });
    } else {
      sections.push({
        title: '1. حساب الكهرباء بالتعرفة المخصصة',
        detail: `استهلاكك الشهري ${monthlyKwh} ك.و.س مضروب في السعر المحدد (${calculation.appliedRatePerKwh.toFixed(2)} ${sym}) مضافاً إليه الاشتراك الثابت (${calculation.capacityFeeMonthly.toFixed(d)} ${sym}).`,
        highlight: `${calculation.totalCostMonthly.toFixed(d)} ${sym}`,
      });
    }
  }

  // Gas explanation if active
  if (isGasEnabled && calculation.gasCalculation && calculation.gasCalculation.totalCostMonthly > 0) {
    const g = calculation.gasCalculation;
    if (isMorocco) {
      sections.push({
        title: `${sections.length + 1}. تكلفة قنينات غاز البوتان (البوطا المدعومة)`,
        detail: `استهلاكك الشهري (${g.tierName}) يُحسب بالسعر الرسمي المدعوم: 50.00 د.م للقنينة الكبيرة (12 كغ) و12.50 د.م للصغيرة (3 كغ).`,
        highlight: `${g.totalCostMonthly.toFixed(d)} ${sym} / شهر`,
      });
    } else if (isLibya) {
      sections.push({
        title: `${sections.length + 1}. تكلفة أسطوانات غاز الطهي (البريقة)`,
        detail: `استهلاكك الشهري (${g.tierName}) يُحسب بسعر مستودعات البريقة الرسمي: 3.000 د.ل لأسطوانة 15 كغ و2.000 د.ل للأسطوانة الصغيرة 5 كغ.`,
        highlight: `${g.totalCostMonthly.toFixed(d)} ${sym} / شهر`,
      });
    } else if (isAlgeria) {
      sections.push({
        title: `${sections.length + 1}. حساب الغاز الطبيعي (سونلغاز كود 23M بالثرمية)`,
        detail: `استهلاك ${g.monthlyM3} م³/شهر يُحوّل في الفاتورة الثلاثية إلى حوالي ${Math.round(g.quarterlyThermie || 0)} ثرمية (بضرب الكمية × 3 أشهر × 9.8)، ويُوزع على الأشطر مع الاشتراك الثابت (28.50 دج/شهر) وضريبة TVA.`,
        highlight: `${(g.totalCostQuarterly || g.totalCostMonthly * 3).toFixed(d)} ${sym} / ثلاثي`,
      });
    } else {
      sections.push({
        title: `${sections.length + 1}. حساب الغاز الطبيعي (STEG BP1)`,
        detail: `استهلاك ${g.monthlyM3} م³/شهر يقع في ${g.tierName} بسعر ${(g.ratePerUnit * 1000).toFixed(0)} مليم/م³ مع معلوم الانسياب (0.350 د.ت) وضريبة TVA 19%${g.isExemptFte ? ' (ومعفى من FTE Gaz)' : ' + معلوم FTE Gaz'}.`,
        highlight: `${g.totalCostBimonthly.toFixed(d)} ${sym} / شهرين`,
      });
    }
  }

  return sections;
}
