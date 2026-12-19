import React, { useState, useMemo } from 'react';
import {
  Zap,
  Flame,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Check,
  Sparkles,
  Printer,
  SlidersHorizontal,
  AirVent,
  Refrigerator,
  Shirt,
  Droplets,
  Home,
  Gauge,
  MessageSquareText,
  Receipt,
  HelpCircle,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Tv,
  Wifi,
  Coffee,
  ChefHat,
  Monitor,
} from 'lucide-react';
import { Appliance, BillCalculationResult, CountryCode, CountryProfile } from '../types';
import { COUNTRIES } from '../data/countries';
import {
  AssistantAnswers,
  AssistantScope,
  ElectricityMethod,
  AcPreset,
  SpaceHeaterType,
  FridgePreset,
  WasherPreset,
  WaterHeaterPreset,
  HomeBasicsPreset,
  INITIAL_ASSISTANT_ANSWERS,
  buildAppliancesFromAnswers,
  generateBillExplanation,
} from '../utils/assistantHelpers';
import { estimateApplianceBillImpact } from '../utils/calculator';
import { BillSummaryCard } from './BillSummaryCard';
import { EnergyBreakdownChart } from './EnergyBreakdownChart';

export type AssistantStepId =
  | 'scope'
  | 'country'
  | 'meter'
  | 'elec_method'
  | 'direct_kwh'
  | 'ac'
  | 'fridge'
  | 'washer'
  | 'water_heater'
  | 'home_basics'
  | 'gas_usage'
  | 'result';

interface EnergyAssistantProps {
  country: CountryProfile;
  onSelectCountry: (country: CountryProfile) => void;
  appliances: Appliance[];
  onUpdateAppliances: (appliances: Appliance[]) => void;
  isGasEnabled: boolean;
  onSetGasEnabled: (enabled: boolean) => void;
  gasM3Monthly: number;
  onChangeGasM3: (m3: number) => void;
  bottleCount12kg: number;
  onChangeBottleCount12kg: (count: number) => void;
  bottleCount3kg: number;
  onChangeBottleCount3kg: (count: number) => void;
  calculation: BillCalculationResult;
  ecoModeActive: boolean;
  onToggleEcoMode: () => void;
  onOpenPrintModal: () => void;
  onSwitchToManualMode: () => void;
  onOpenCountryModal: () => void;
}

// Reusable harmonious class tokens (60-30-10 Slate + White + Amber)
const CARD_CLS =
  'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs dark:shadow-none';
const PANEL_CLS =
  'bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl';
const OPTION_ACTIVE_CLS =
  'bg-amber-50 dark:bg-amber-500/15 border-amber-500 text-slate-900 dark:text-white font-bold shadow-2xs';
const OPTION_IDLE_CLS =
  'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700';
const CHIP_ACTIVE_CLS =
  'bg-amber-500/15 dark:bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-300 font-bold';
const CHIP_IDLE_CLS =
  'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700';
const INPUT_CLS =
  'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none';
const PRIMARY_BTN_CLS =
  'w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 shadow-xs';

export const EnergyAssistant: React.FC<EnergyAssistantProps> = ({
  country,
  onSelectCountry,
  onUpdateAppliances,
  isGasEnabled,
  onSetGasEnabled,
  gasM3Monthly,
  onChangeGasM3,
  bottleCount12kg,
  onChangeBottleCount12kg,
  bottleCount3kg,
  onChangeBottleCount3kg,
  calculation,
  ecoModeActive,
  onToggleEcoMode,
  onOpenPrintModal,
  onSwitchToManualMode,
  onOpenCountryModal,
}) => {
  const [step, setStep] = useState<AssistantStepId>('scope');
  const [answers, setAnswers] = useState<AssistantAnswers>({
    ...INITIAL_ASSISTANT_ANSWERS,
    includeHomeBasics: false,
  });
  const [directInputPeriod, setDirectInputPeriod] = useState<'monthly' | 'periodic'>('monthly');
  const [showCustomInputs, setShowCustomInputs] = useState(false);

  const isTunisia = country.code === 'TN' || country.specialRegime === 'TUNISIA_STEG_2026';
  const isAlgeria = country.code === 'DZ' || country.specialRegime === 'ALGERIA_SONELGAZ_2026';
  const isMorocco = country.code === 'MA' || country.specialRegime === 'MOROCCO_ONEE_2026';
  const isLibya = country.code === 'LY' || country.specialRegime === 'LIBYA_GECOL_2026';

  const stepFlow = useMemo<AssistantStepId[]>(() => {
    const flow: AssistantStepId[] = ['scope', 'country'];
    const includesElec = answers.scope !== 'gas';
    const includesGas = answers.scope === 'gas' || answers.scope === 'both';

    if (includesElec) {
      if (isTunisia || isAlgeria || isLibya) {
        flow.push('meter');
      }
      flow.push('elec_method');
      if (answers.elecMethod === 'direct_kwh') {
        flow.push('direct_kwh');
      } else {
        flow.push('ac', 'fridge', 'washer', 'water_heater', 'home_basics');
      }
    }

    if (includesGas) {
      flow.push('gas_usage');
    }

    flow.push('result');
    return flow;
  }, [answers.scope, answers.elecMethod, isTunisia, isAlgeria, isLibya]);

  const currentStepIndex = Math.max(0, stepFlow.indexOf(step));
  const totalQuestionSteps = Math.max(1, stepFlow.length - 1);
  const progressPercent =
    step === 'result'
      ? 100
      : Math.round(((currentStepIndex + 1) / totalQuestionSteps) * 100);

  const goNextFrom = (fromStep: AssistantStepId, overrideFlow?: AssistantStepId[]) => {
    const activeFlow = overrideFlow || stepFlow;
    const idx = activeFlow.indexOf(fromStep);
    if (idx >= 0 && idx + 1 < activeFlow.length) {
      setStep(activeFlow[idx + 1]);
    }
  };

  const syncAnswersAndAppliances = (nextAnswers: AssistantAnswers) => {
    setAnswers(nextAnswers);
    onUpdateAppliances(buildAppliancesFromAnswers(nextAnswers));
  };

  const navigateToStep = (targetStep: AssistantStepId, baseAnswers?: AssistantAnswers) => {
    const sourceAnswers = baseAnswers || answers;
    if (targetStep === 'home_basics' && sourceAnswers.includeHomeBasics === false) {
      syncAnswersAndAppliances({ ...sourceAnswers, includeHomeBasics: true });
    }
    setStep(targetStep);
  };

  const goBack = () => {
    const idx = stepFlow.indexOf(step);
    if (idx > 0) {
      navigateToStep(stepFlow[idx - 1]);
    }
  };

  const handleRestart = () => {
    const cleanAnswers: AssistantAnswers = {
      ...INITIAL_ASSISTANT_ANSWERS,
      includeHomeBasics: false,
    };
    setAnswers(cleanAnswers);
    setShowCustomInputs(false);
    setDirectInputPeriod('monthly');
    onSetGasEnabled(false);
    onChangeGasM3(0);
    onChangeBottleCount12kg(0);
    onChangeBottleCount3kg(0);
    onUpdateAppliances(buildAppliancesFromAnswers(cleanAnswers));
    setStep('scope');
  };

  const handleSelectScope = (scope: AssistantScope) => {
    const next: AssistantAnswers = {
      ...answers,
      scope,
    };
    if (scope === 'electricity') {
      onSetGasEnabled(false);
    } else {
      onSetGasEnabled(true);
    }
    syncAnswersAndAppliances(next);
    setStep('country');
  };

  const handleSelectCountry = (code: CountryCode) => {
    const found = COUNTRIES.find((c) => c.code === code);
    if (!found) return;
    onSelectCountry({ ...found });

    if (code === 'CUSTOM') {
      setShowCustomInputs(true);
      return;
    }

    setShowCustomInputs(false);
    const includesElec = answers.scope !== 'gas';
    if (!includesElec) {
      setStep('gas_usage');
    } else if (code === 'TN' || code === 'DZ' || code === 'LY') {
      setStep('meter');
    } else {
      setStep('elec_method');
    }
  };

  const handleSelectElecMethod = (method: ElectricityMethod) => {
    const next: AssistantAnswers = {
      ...answers,
      elecMethod: method,
    };
    syncAnswersAndAppliances(next);
    setStep(method === 'direct_kwh' ? 'direct_kwh' : 'ac');
  };

  const handleDirectKwhChange = (inputVal: number, periodMode: 'monthly' | 'periodic') => {
    const safeVal = Math.max(0, Number(inputVal) || 0);
    const divisor = periodMode === 'periodic' ? (isAlgeria ? 3 : isTunisia ? 2 : 1) : 1;
    const monthly = safeVal / divisor;
    syncAnswersAndAppliances({
      ...answers,
      elecMethod: 'direct_kwh',
      directKwhMonthly: monthly,
    });
  };

  const handleSelectAcPreset = (preset: AcPreset) => {
    let acCount = 1;
    let acBtu = 12000;
    let acWatts = 1000;
    let acHoursPerDay = 4;
    let acIsInverter = false;

    if (preset === 'single_standard') {
      acCount = 1;
      acBtu = 12000;
      acWatts = 1000;
      acHoursPerDay = 4;
      acIsInverter = false;
    } else if (preset === 'single_inverter') {
      acCount = 1;
      acBtu = 12000;
      acWatts = 1000;
      acHoursPerDay = 6;
      acIsInverter = true;
    } else if (preset === 'multi_heavy') {
      acCount = 2;
      acBtu = 12000;
      acWatts = 1000;
      acHoursPerDay = 6;
      acIsInverter = false;
    }

    const nextHasSpaceHeater = preset === 'none' ? false : answers.hasSpaceHeater;
    const isHeatingMode = answers.acMode === 'heating';

    syncAnswersAndAppliances({
      ...answers,
      acPreset: preset,
      acCount,
      acBtu,
      acWatts,
      acHoursPerDay,
      acDaysPerWeek: 7,
      acIsInverter,
      acTempSetting: isHeatingMode ? 20 : 24,
      hasSpaceHeater: nextHasSpaceHeater,
    });

    if (preset === 'none') {
      setStep('fridge');
    }
  };

  const handleSelectWinterHeaterOnly = () => {
    syncAnswersAndAppliances({
      ...answers,
      acPreset: 'none',
      hasSpaceHeater: true,
      spaceHeaterType: answers.spaceHeaterType || 'oil_1500',
      spaceHeaterWatts: answers.spaceHeaterWatts ?? 1500,
      spaceHeaterDutyCycle: answers.spaceHeaterDutyCycle ?? 0.6,
      spaceHeaterCount: answers.spaceHeaterCount ?? 1,
      spaceHeaterHoursPerDay: answers.spaceHeaterHoursPerDay ?? 3,
      spaceHeaterDaysPerWeek: answers.spaceHeaterDaysPerWeek ?? 7,
    });
  };

  const handleSelectFridgePreset = (preset: FridgePreset) => {
    let fridgeWatts = 140;
    let fridgeEnergyClass: AssistantAnswers['fridgeEnergyClass'] = 'A+';
    let freezerCount = 0;

    if (preset === 'standard') {
      fridgeWatts = 140;
      fridgeEnergyClass = 'A+';
      freezerCount = 0;
    } else if (preset === 'large') {
      fridgeWatts = 210;
      fridgeEnergyClass = 'A++';
      freezerCount = 0;
    } else if (preset === 'with_freezer') {
      fridgeWatts = 140;
      fridgeEnergyClass = 'A+';
      freezerCount = 1;
    }

    syncAnswersAndAppliances({
      ...answers,
      fridgePreset: preset,
      fridgeCount: 1,
      fridgeWatts,
      fridgeEnergyClass,
      fridgeDutyCycle: 0.32,
      freezerCount,
    });

    if (preset === 'none') {
      setStep('washer');
    }
  };

  const handleSelectWasherPreset = (preset: WasherPreset) => {
    let washerWashTemp: AssistantAnswers['washerWashTemp'] = '40c';
    let washerCyclesPerWeek = 3;

    if (preset === 'eco_cold') {
      washerWashTemp = 'cold';
      washerCyclesPerWeek = 2;
    } else if (preset === 'normal_40') {
      washerWashTemp = '40c';
      washerCyclesPerWeek = 3;
    } else if (preset === 'heavy_60') {
      washerWashTemp = '60c';
      washerCyclesPerWeek = 5;
    }

    syncAnswersAndAppliances({
      ...answers,
      washerPreset: preset,
      washerWatts: 1800,
      washerWashTemp,
      washerCyclesPerWeek,
      washerHoursPerCycle: 1.5,
    });

    if (preset === 'none') {
      setStep('water_heater');
    }
  };

  const handleSelectWaterHeaterPreset = (preset: WaterHeaterPreset) => {
    let waterHeaterHoursPerDay = 1;
    if (preset === 'light') waterHeaterHoursPerDay = 1;
    else if (preset === 'medium') waterHeaterHoursPerDay = 1.5;
    else if (preset === 'heavy') waterHeaterHoursPerDay = 3;

    const nextAnswers: AssistantAnswers = {
      ...answers,
      waterHeaterPreset: preset,
      waterHeaterCount: 1,
      waterHeaterWatts: 1500,
      waterHeaterHoursPerDay,
      waterHeaterDaysPerWeek: 7,
      includeHomeBasics: preset === 'none' ? true : answers.includeHomeBasics,
    };
    syncAnswersAndAppliances(nextAnswers);

    if (preset === 'none') {
      setStep('home_basics');
    }
  };

  const handleSelectHomeBasicsPreset = (preset: HomeBasicsPreset) => {
    if (preset === 'light') {
      syncAnswersAndAppliances({
        ...answers,
        includeHomeBasics: true,
        homeBasicsPreset: preset,
        lightingWatts: 30,
        lightingHoursPerDay: 4,
        tvCount: 1,
        tvHoursPerDay: 3,
        hasWifiRouter: true,
        hasKettleMicrowave: false,
        hasElectricOven: false,
        hasAirFryer: false,
        hasIron: false,
        hasComputer: false,
        hasWaterPump: false,
      });
    } else if (preset === 'medium') {
      syncAnswersAndAppliances({
        ...answers,
        includeHomeBasics: true,
        homeBasicsPreset: preset,
        lightingWatts: 60,
        lightingHoursPerDay: 4,
        tvCount: 1,
        tvHoursPerDay: 4,
        hasWifiRouter: true,
        hasKettleMicrowave: true,
        kettleHoursPerDay: 0.17,
        hasElectricOven: false,
        hasAirFryer: false,
        hasIron: true,
        ironDaysPerWeek: 2,
        hasComputer: false,
        hasWaterPump: false,
      });
    } else {
      syncAnswersAndAppliances({
        ...answers,
        includeHomeBasics: true,
        homeBasicsPreset: preset,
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
        hasWaterPump: false,
      });
    }
  };

  const acImpact = useMemo(() => {
    if (answers.acPreset === 'none' || answers.acCount <= 0) return null;
    const acOnlyList = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      includeHomeBasics: false,
      scope: 'electricity',
      elecMethod: 'appliances',
      acPreset: answers.acPreset,
      acMode: answers.acMode,
      acCount: answers.acCount,
      acBtu: answers.acBtu,
      acWatts: answers.acWatts,
      acHoursPerDay: answers.acHoursPerDay,
      acDaysPerWeek: answers.acDaysPerWeek,
      acIsInverter: answers.acIsInverter,
      acTempSetting: answers.acTempSetting,
    });
    const acApp = acOnlyList.find((a) => a.category === 'cooling' && a.enabled);
    if (!acApp) return null;

    const otherApps = buildAppliancesFromAnswers({
      ...answers,
      acPreset: 'none',
    }).filter((a) => a.enabled);

    return estimateApplianceBillImpact(acApp, country, otherApps);
  }, [answers, country]);

  const spaceHeaterImpact = useMemo(() => {
    if (!answers.hasSpaceHeater || (answers.spaceHeaterHoursPerDay ?? 0) <= 0) return null;
    const heaterOnlyList = buildAppliancesFromAnswers({
      ...INITIAL_ASSISTANT_ANSWERS,
      includeHomeBasics: false,
      scope: 'electricity',
      elecMethod: 'appliances',
      acPreset: 'none',
      hasSpaceHeater: true,
      spaceHeaterType: answers.spaceHeaterType,
      spaceHeaterWatts: answers.spaceHeaterWatts,
      spaceHeaterDutyCycle: answers.spaceHeaterDutyCycle,
      spaceHeaterCount: answers.spaceHeaterCount,
      spaceHeaterHoursPerDay: answers.spaceHeaterHoursPerDay,
      spaceHeaterDaysPerWeek: answers.spaceHeaterDaysPerWeek,
    });
    const heaterApp = heaterOnlyList.find((a) => a.category === 'heating' && a.enabled);
    if (!heaterApp) return null;

    const otherApps = buildAppliancesFromAnswers({
      ...answers,
      hasSpaceHeater: false,
    }).filter((a) => a.enabled);

    return estimateApplianceBillImpact(heaterApp, country, otherApps);
  }, [answers, country]);

  const periodicBillAmount = isAlgeria
    ? isGasEnabled && calculation.combinedTotalQuarterly
      ? calculation.combinedTotalQuarterly
      : calculation.totalCostQuarterly
    : isTunisia
    ? isGasEnabled && calculation.combinedTotalBimonthly
      ? calculation.combinedTotalBimonthly
      : calculation.totalCostBimonthly
    : isGasEnabled && calculation.combinedTotalMonthly
    ? calculation.combinedTotalMonthly
    : calculation.totalCostMonthly;

  const monthlyDisplayAmount =
    isGasEnabled && calculation.combinedTotalMonthly !== undefined
      ? calculation.combinedTotalMonthly
      : calculation.totalCostMonthly;

  const periodicTitle = isAlgeria
    ? 'فاتورة الثلاثي (كل 3 أشهر)'
    : isTunisia
    ? 'فاتورة شهرين (STEG الدورية)'
    : 'الفاتورة الشهرية التقديرية';

  const explanationSections = useMemo(
    () => generateBillExplanation(calculation, country, isGasEnabled, answers.scope),
    [calculation, country, isGasEnabled, answers.scope]
  );

  const answeredSummaryChips = useMemo(() => {
    const chips: { label: string; targetStep: AssistantStepId }[] = [];
    if (answers.scope) {
      chips.push({
        label:
          answers.scope === 'electricity'
            ? 'النوع: الكهرباء'
            : answers.scope === 'gas'
            ? 'النوع: الغاز'
            : 'النوع: الكهرباء والغاز',
        targetStep: 'scope',
      });
    }
    if (currentStepIndex > 1 || step === 'result') {
      chips.push({
        label: `${country.flag} ${country.name.split('(')[0].trim()}`,
        targetStep: 'country',
      });
    }
    if (answers.scope !== 'gas' && answers.elecMethod) {
      chips.push({
        label:
          answers.elecMethod === 'direct_kwh'
            ? `استهلاك مباشر: ${Math.round(answers.directKwhMonthly)} ك.و.س`
            : 'حساب حسب الأجهزة',
        targetStep: 'elec_method',
      });
    }
    return chips;
  }, [answers.scope, answers.elecMethod, answers.directKwhMonthly, country, currentStepIndex, step]);

  const getCategoryMonthlyKwh = (cats: string[]) =>
    calculation.applianceBreakdown
      .filter((item) => cats.includes(item.category))
      .reduce((sum, item) => sum + item.monthlyKwh, 0);

  // ========================================================
  // FINAL STEP VIEW: Detailed Bill + Explanation
  // ========================================================
  if (step === 'result') {
    const hasExistingElec = answers.scope !== 'gas' && calculation.totalMonthlyKwh > 0;
    const isCloseToTier =
      calculation.kwhToNextTier !== null &&
      calculation.kwhToNextTier > 0 &&
      calculation.kwhToNextTier <= 30;

    return (
      <div className="space-y-6">
        {/* Top Result Action Header */}
        <div className={`${CARD_CLS} p-5 md:p-6 flex flex-wrap items-center justify-between gap-4`}>
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>انتهت المحاكاة</span>
                <span aria-hidden="true">·</span>
                <span>{country.flag} {country.name.split('(')[0].trim()}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {answers.scope === 'gas'
                    ? 'فاتورة الغاز فقط'
                    : answers.scope === 'both'
                    ? 'كهرباء + غاز'
                    : 'الكهرباء فقط'}
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                إليك فاتورتك التقديرية المفصلة وتفسير الاحتساب
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={goBack}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors flex items-center gap-1.5"
            >
              <ArrowRight className="w-4 h-4" />
              <span>تعديل الإجابة السابقة</span>
            </button>

            {answers.scope !== 'gas' && (
              <button
                type="button"
                onClick={onSwitchToManualMode}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>تعديل الأجهزة يدوياً</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenPrintModal}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / تصدير PDF</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>حساب جديد</span>
            </button>
          </div>
        </div>

        {/* Plain-language Specialist Explanation Card */}
        <div className={`${CARD_CLS} p-5 md:p-6 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
            <div className="flex items-center gap-2.5">
              <MessageSquareText className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  كيف تم احتساب هذا المبلغ؟ (تفسير مبسط لفاتورتك)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  شرح واضح لكل بند في الفاتورة وفق التعرفة الرسمية المعمول بها في {country.name.split('(')[0].trim()}
                </p>
              </div>
            </div>

            {hasExistingElec && answers.elecMethod !== 'direct_kwh' && (
              <button
                type="button"
                onClick={onToggleEcoMode}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                  ecoModeActive
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 border-emerald-700 dark:border-emerald-600'
                    : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {ecoModeActive
                    ? 'إلغاء محاكاة التوفير'
                    : 'اختبر وضع التوفير (مكيف 24°C وغسيل بارد)'}
                </span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {explanationSections.length === 0 ? (
              <div className={`${PANEL_CLS} p-4 text-xs text-slate-500 dark:text-slate-400`}>
                لم يتم إدخال أي استهلاك للكهرباء أو الغاز بعد. يمكنك العودة خطوة للخلف لتحديد أجهزتك أو استهلاك الغاز.
              </div>
            ) : (
              explanationSections.map((sec, idx) => (
                <div
                  key={idx}
                  className={`${PANEL_CLS} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{sec.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{sec.detail}</p>
                  </div>
                  {sec.highlight && (
                    <div className="shrink-0 font-mono font-bold text-sm text-amber-700 dark:text-amber-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-lg tabular-nums self-start sm:self-center">
                      {sec.highlight}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {hasExistingElec && isCloseToTier && (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-slate-700 dark:text-slate-200 leading-relaxed">
                <strong>تنبيه شريحة قريبة:</strong> يفصلك فقط{' '}
                <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {Math.round(calculation.kwhToNextTier!)} ك.و.س
                </span>{' '}
                عن الانتقال إلى الشريحة الأعلى. تقليل تشغيل المكيف أو السخان بمعدل بسيط يحافظ على تسعيرة أقل لكامل فاتورتك.
              </div>
            </div>
          )}
        </div>

        {/* Full Existing Official Bill Summary Card */}
        <BillSummaryCard
          calculation={calculation}
          country={country}
          ecoModeActive={ecoModeActive}
          onOpenCountryModal={onOpenCountryModal}
          isGasEnabled={isGasEnabled}
          onGoToGasTab={() => setStep('gas_usage')}
        />

        {/* Breakdown Chart if electricity has usage */}
        {hasExistingElec && (
          <EnergyBreakdownChart calculation={calculation} country={country} />
        )}
      </div>
    );
  }

  // ========================================================
  // INTERACTIVE STEP-BY-STEP QUESTIONNAIRE + LIVE SIMULATOR
  // ========================================================
  return (
    <div className="space-y-4">
      {/* Compact Welcome & Progress Strip */}
      <div className={`${CARD_CLS} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                المساعد التفاعلي لحساب فاتورة الكهرباء والغاز
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                أجب عن سؤال واحد في كل مرة، واضبط المعطيات بدقة لترى فاتورتك تتحدّث مباشرة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              الخطوة {currentStepIndex + 1} من {totalQuestionSteps}
            </span>
            <button
              type="button"
              onClick={onSwitchToManualMode}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              الحاسبة المتقدمة
            </button>
          </div>
        </div>

        {/* Clean Progress Bar */}
        <div className="mt-3.5 w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Clickable Trail of Answered Steps */}
        {answeredSummaryChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">اختياراتك:</span>
            {answeredSummaryChips.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(chip.targetStep)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400 dark:hover:border-amber-500/50 transition-colors"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Split: Question Area (7 cols) + Live Bill Simulator (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Active Question Card */}
        <div className={`lg:col-span-7 ${CARD_CLS} p-5 sm:p-6 space-y-5`}>
          
          {/* STEP 1: SCOPE */}
          {step === 'scope' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold">مرحباً بك في KahrabaCalc</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  ماذا تودّ أن نحسب لك اليوم؟
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  اختر نوع الفاتورة التي تريد محاكاتها، وسأرافقك خطوة بخطوة بأسئلة بسيطة دون الحاجة لأي خبرة تقنية.
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectScope('electricity')}
                  className={`w-full p-4 rounded-xl border ${OPTION_IDLE_CLS} hover:border-amber-500 transition-all text-right flex items-center justify-between gap-4 group min-h-[64px]`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                        فاتورة الكهرباء فقط
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        حساب استهلاك الأجهزة المنزلية أو كمية الكيلوواط وفق تعرفة بلدك
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-amber-500 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectScope('gas')}
                  className={`w-full p-4 rounded-xl border ${OPTION_IDLE_CLS} hover:border-orange-500 transition-all text-right flex items-center justify-between gap-4 group min-h-[64px]`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-500/20 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                        فاتورة الغاز فقط
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        غاز المدينة (تونس والجزائر) أو قنينات وأسطوانات الغاز (المغرب وليبيا)
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-orange-500 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectScope('both')}
                  className={`w-full p-4 rounded-xl border ${OPTION_IDLE_CLS} hover:border-emerald-500 transition-all text-right flex items-center justify-between gap-4 group min-h-[64px]`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center shrink-0">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        الكهرباء والغاز معاً (الفاتورة الشاملة)
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        محاكاة كاملة للميزانية الشهرية أو الدورية للكهرباء والغاز في المنزل
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: COUNTRY */}
          {step === 'country' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold">تحديد التعرفة الرسمية</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  في أي بلد تقيم، وما هي شركة الكهرباء والغاز لديك؟
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  لكل دولة نظام شرائح وضرائب ودورة فوترة خاصة بها (شهرية، كل شهرين، أو كل 3 أشهر).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {COUNTRIES.map((c) => {
                  const isSelected = country.code === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleSelectCountry(c.code)}
                      className={`p-3.5 rounded-xl border text-right transition-all flex items-center justify-between gap-3 min-h-[60px] ${
                        isSelected ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl leading-none">{c.flag}</span>
                        <div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {c.name.split('(')[0].trim()}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {c.code === 'TN'
                              ? 'STEG · فاتورة كل شهرين'
                              : c.code === 'DZ'
                              ? 'سونلغاز · فاتورة كل 3 أشهر'
                              : c.code === 'MA'
                              ? 'ONEE · فاتورة شهرية وبوطا'
                              : c.code === 'LY'
                              ? 'GECOL · قرار 92 والبريقة'
                              : 'إدخال سعر مخصص'}
                          </div>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {(country.code === 'CUSTOM' || showCustomInputs) && (
                <div className={`${PANEL_CLS} p-4 space-y-3`}>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">ضبط التعرفة المخصصة:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                        سعر الكيلوواط الساعي (kWh):
                      </label>
                      <input
                        type="number"
                        step={0.01}
                        min={0}
                        value={country.tiers[0]?.ratePerKwh ?? 0.15}
                        onChange={(e) => {
                          const val = Math.max(0, parseFloat(e.target.value) || 0);
                          onSelectCountry({
                            ...country,
                            tiers: [{ ...country.tiers[0], ratePerKwh: val }],
                          });
                        }}
                        className={`w-full ${INPUT_CLS} px-3 py-2 font-mono text-sm`}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                        رمز العملة (مثال: ر.س / ج.م / $):
                      </label>
                      <input
                        type="text"
                        value={country.currencySymbol}
                        onChange={(e) =>
                          onSelectCountry({ ...country, currencySymbol: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS} px-3 py-2 font-mono text-sm`}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setStep(answers.scope === 'gas' ? 'gas_usage' : 'elec_method')
                    }
                    className={PRIMARY_BTN_CLS}
                  >
                    متابعة بهذه التعرفة
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: METER / SUBSCRIPTION TYPE (TN / DZ / LY) */}
          {step === 'meter' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold">إعداد العداد والاشتراك</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {isTunisia
                    ? 'ما هي قدرة العداد الكهربائي في منزلك (STEG)؟'
                    : isAlgeria
                    ? 'ما هي استطاعة الاشتراك ونوع السكن (سونلغاز)؟'
                    : 'ما هي فئة الاشتراك وطريقة الدفع لديك (GECOL)؟'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {isTunisia
                    ? 'تؤثر قدرة العداد على المعلوم القار الشهري (700 مليم لكل kVA). إذا لم تكن متأكداً اختر 5 kVA القياسي.'
                    : isAlgeria
                    ? 'الاستطاعة القياسية لمعظم المنازل هي 6 kW، والرسم على السكن 400 دج للسكن العادي حسب قانون المالية 2026.'
                    : 'تعتمد التعرفة الليبية على فئة المشترك وطريقة السداد وفق قرار مجلس الوزراء رقم 92.'}
                </p>
              </div>

              {isTunisia && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { kva: 5, title: '5 kVA — عداد منزلي قياسي (الأكثر شيوعاً)', sub: 'معلوم قدرة: 3.500 د.ت/شهر' },
                    { kva: 2, title: '2 kVA — عداد اقتصادي صغير', sub: 'معلوم قدرة: 1.400 د.ت/شهر' },
                    { kva: 3, title: '3 kVA — شقة أو استهلاك خفيف', sub: 'معلوم قدرة: 2.100 د.ت/شهر' },
                    { kva: 10, title: '10 kVA — فيلا أو 3 أطوار (Triphasé)', sub: 'معلوم قدرة: 7.000 د.ت/شهر' },
                  ].map((opt) => (
                    <button
                      key={opt.kva}
                      type="button"
                      onClick={() => {
                        onSelectCountry({
                          ...country,
                          meterKva: opt.kva,
                          fixedChargeMonthly: opt.kva * 0.7,
                        });
                        setStep('elec_method');
                      }}
                      className={`p-3.5 rounded-xl border text-right transition-all ${
                        (country.meterKva || 5) === opt.kva ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                      }`}
                    >
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              )}

              {isAlgeria && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { kw: 6, housing: 400, title: 'منزل قياسي (6 kW · سكن فردي)', sub: 'الاشتراك 26.22 دج/شهر · رسم السكن 400 دج' },
                    { kw: 3, housing: 400, title: 'شقة صغيرة (3 kW · سكن فردي)', sub: 'الاشتراك 13.11 دج/شهر · رسم السكن 400 دج' },
                    { kw: 9, housing: 400, title: 'منزل بمكيفات (9 kW · سكن فردي)', sub: 'الاشتراك 39.33 دج/شهر · رسم السكن 400 دج' },
                    { kw: 6, housing: 800, title: 'محل أو منطقة خاصة (6 kW · 800 دج)', sub: 'الاشتراك 26.22 دج/شهر · رسم السكن 800 دج' },
                  ].map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        onSelectCountry({
                          ...country,
                          meterKwPower: opt.kw,
                          fixedChargeMonthly: opt.kw * 4.37,
                          housingTaxQuarterly: opt.housing,
                        });
                        setStep('elec_method');
                      }}
                      className={`p-3.5 rounded-xl border text-right transition-all ${
                        (country.meterKwPower || 6) === opt.kw && (country.housingTaxQuarterly || 400) === opt.housing
                          ? OPTION_ACTIVE_CLS
                          : OPTION_IDLE_CLS
                      }`}
                    >
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              )}

              {isLibya && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { id: 'ly_home_salary', title: 'منزلي (خصم من المرتب / أقساط)', sub: '25 درهماً / ك.و.س (0.025 د.ل)' },
                    { id: 'ly_home_cash', title: 'منزلي (السداد النقدي / كاش)', sub: '40 درهماً / ك.و.س (0.040 د.ل)' },
                    { id: 'ly_commercial', title: 'تجاري (محلات وأنشطة)', sub: '80 درهماً / ك.و.س (0.080 د.ل)' },
                    { id: 'ly_industrial_light', title: 'صناعي خفيف / ورش', sub: '60 درهماً / ك.و.س (0.060 د.ل)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onSelectCountry({
                          ...country,
                          libyaPaymentType: opt.id as any,
                        });
                        setStep('elec_method');
                      }}
                      className={`p-3.5 rounded-xl border text-right transition-all ${
                        (country.libyaPaymentType === 'salary_deduction'
                          ? 'ly_home_salary'
                          : country.libyaPaymentType === 'cash'
                          ? 'ly_home_cash'
                          : country.libyaPaymentType || 'ly_home_salary') === opt.id
                          ? OPTION_ACTIVE_CLS
                          : OPTION_IDLE_CLS
                      }`}
                    >
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: ELECTRICITY METHOD */}
          {step === 'elec_method' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold">طريقة التقدير</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  كيف تفضّل حساب استهلاك الكهرباء؟
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  يمكنني تقدير الاستهلاك معك انطلاقاً من أجهزتك اليومية مع ضبط كل معامل بدقة، أو حساب الفاتورة مباشرة من رقم الكيلوواط الساعي (kWh).
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => handleSelectElecMethod('appliances')}
                  className={`w-full p-4 rounded-xl border ${OPTION_IDLE_CLS} hover:border-amber-500 transition-all text-right flex items-center justify-between gap-4 group`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center shrink-0">
                      <Home className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                        اسألني عن أجهزتي في المنزل (مع تعديل المواصفات لكل جهاز)
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        5 خطوات تفاعلية: المكيف، الثلاجة، الغسالة، سخان الماء، والإنارة والمطبخ
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-amber-500 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectElecMethod('direct_kwh')}
                  className={`w-full p-4 rounded-xl border ${OPTION_IDLE_CLS} hover:border-sky-500 transition-all text-right flex items-center justify-between gap-4 group`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/20 flex items-center justify-center shrink-0">
                      <Gauge className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                        لدي رقم الاستهلاك بالكيلوواط (kWh) من العداد أو الفاتورة
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        أدخل رقم الكيلوواط مباشرة لتحصل على تفصيل المبلغ والضرائب فوراً
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-sky-500 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4B: DIRECT KWH INPUT */}
          {step === 'direct_kwh' && (
            <div className="space-y-5">
              <div className="space-y-1">
                <span className="text-xs text-sky-600 dark:text-sky-400 font-semibold">إدخال قراءة العداد</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  كم يبلغ استهلاكك من الكهرباء بالكيلوواط (kWh)؟
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  اختر الفترة الموافقة للرقم الذي لديك، وحرّك المؤشر أو اكتب الرقم مباشرة.
                </p>
              </div>

              {(isTunisia || isAlgeria) && (
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
                  <button
                    type="button"
                    onClick={() => setDirectInputPeriod('monthly')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      directInputPeriod === 'monthly'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    استهلاك شهر واحد
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirectInputPeriod('periodic')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      directInputPeriod === 'periodic'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isAlgeria ? 'استهلاك الفاتورة الثلاثية (3 أشهر)' : 'استهلاك الفاتورة الثنائية (شهرين)'}
                  </button>
                </div>
              )}

              {(() => {
                const multiplier =
                  directInputPeriod === 'periodic' ? (isAlgeria ? 3 : isTunisia ? 2 : 1) : 1;
                const displayValue = Math.round(answers.directKwhMonthly * multiplier);
                const maxSlider = 1500 * multiplier;

                return (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                        الكمية ({directInputPeriod === 'periodic' ? (isAlgeria ? 'لكل 3 أشهر' : 'لكل شهرين') : 'شهرياً'}):
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={10000}
                          value={displayValue}
                          onChange={(e) =>
                            handleDirectKwhChange(parseFloat(e.target.value) || 0, directInputPeriod)
                          }
                          className={`w-28 ${INPUT_CLS} px-3 py-1.5 text-center font-mono font-bold text-base tabular-nums`}
                        />
                        <span className="text-xs text-slate-500 dark:text-slate-400">ك.و.س</span>
                      </div>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={maxSlider}
                      step={5}
                      value={Math.min(maxSlider, displayValue)}
                      onChange={(e) =>
                        handleDirectKwhChange(parseFloat(e.target.value) || 0, directInputPeriod)
                      }
                      className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'اقتصادي', val: 90 * multiplier },
                        { label: 'عادي', val: 180 * multiplier },
                        { label: 'متوسط', val: 280 * multiplier },
                        { label: 'مرتفع (مكيف)', val: 450 * multiplier },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => handleDirectKwhChange(p.val, directInputPeriod)}
                          className={`p-2.5 rounded-xl border text-center transition-colors ${
                            Math.abs(displayValue - p.val) < 5 ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                          }`}
                        >
                          <div className="text-xs">{p.label}</div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {p.val} ك.و.س
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <button
                type="button"
                onClick={() => goNextFrom('direct_kwh')}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <span>
                  {answers.scope === 'both' ? 'التالي: استهلاك الغاز' : 'عرض الفاتورة التقديرية والتفسير'}
                </span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 5A: AIR CONDITIONER & WINTER ELECTRIC HEATING */}
          {step === 'ac' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <AirVent className="w-5 h-5" />
                  <span className="text-xs font-semibold">السؤال 1 من 5 — التكييف والتدفئة الشتوية</span>
                </div>
                {(answers.acPreset !== 'none' || answers.hasSpaceHeater) && (
                  <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                    ~{Math.round(getCategoryMonthlyKwh(['cooling', 'heating']))} ك.و.س/شهر
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                هل تستخدم المكيف أو التدفئة الكهربائية هذا الشهر؟
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختر التكييف (تبريد صيفي أو تدفئة شتوية)، أو مدفأة كهربائية شتوية (شوفاج / دفاية) وحدّد ساعات التشغيل.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelectAcPreset('none')}
                  className={`p-3.5 rounded-xl border text-right transition-all ${
                    answers.acPreset === 'none' && !answers.hasSpaceHeater ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900 dark:text-white">لا أستخدم تكييفاً ولا مدفأة</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">0 ك.و.س للتبريد والتدفئة</div>
                </button>

                <button
                  type="button"
                  onClick={handleSelectWinterHeaterOnly}
                  className={`p-3.5 rounded-xl border text-right transition-all ${
                    answers.acPreset === 'none' && answers.hasSpaceHeater ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                    <span>مدفأة كهربائية شتوية (شوفاج / دفاية)</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">زيتية، هالوجين/كوارتز، أو مروحة حرارية</div>
                </button>

                {[
                  { id: 'single_standard' as AcPreset, title: 'مكيف واحد عادي (~4 س/يوم)', sub: '12,000 BTU — تبريد أو تدفئة' },
                  { id: 'single_inverter' as AcPreset, title: 'مكيف انفرتر موفر (~6 س/يوم)', sub: 'يوفر 35% — تبريد أو تدفئة' },
                  { id: 'multi_heavy' as AcPreset, title: 'مكيفان أو استخدام مكثف (~6 س)', sub: 'تشغيل صيفي أو شتوي مرتفع' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectAcPreset(opt.id)}
                    className={`p-3.5 rounded-xl border text-right transition-all ${
                      answers.acPreset === opt.id ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{opt.sub}</div>
                  </button>
                ))}
              </div>

              {answers.acPreset !== 'none' && (
                <div className={`${PANEL_CLS} p-4 space-y-4`}>
                  {/* Cooling vs Winter Heating Mode */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">وضع تشغيل المكيف:</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          syncAnswersAndAppliances({
                            ...answers,
                            acMode: 'cooling',
                            acTempSetting: 24,
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                          (answers.acMode || 'cooling') === 'cooling' ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                        }`}
                      >
                        تبريد صيفي (Froid)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          syncAnswersAndAppliances({
                            ...answers,
                            acMode: 'heating',
                            acTempSetting: 20,
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                          answers.acMode === 'heating' ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                        }`}
                      >
                        تدفئة شتوية (Chaud)
                      </button>
                    </div>
                  </div>

                  {/* BTU / Capacity */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">سعة وقدرة المكيف (BTU):</span>
                      <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                        {answers.acWatts} واط (متوسط التشغيل الفعلي)
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { btu: 9000, watts: 750, label: '9,000 BTU' },
                        { btu: 12000, watts: 1000, label: '12,000 BTU' },
                        { btu: 18000, watts: 1500, label: '18,000 BTU' },
                        { btu: 24000, watts: 2000, label: '24,000 BTU' },
                      ].map((spec) => (
                        <button
                          key={spec.btu}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({
                              ...answers,
                              acBtu: spec.btu,
                              acWatts: spec.watts,
                            })
                          }
                          className={`py-2 px-2.5 rounded-lg text-xs font-mono border transition-colors ${
                            answers.acBtu === spec.btu ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {spec.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hours per day */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">ساعات التشغيل اليومية:</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        {answers.acHoursPerDay} ساعة / يوم
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={24}
                      step={0.5}
                      value={answers.acHoursPerDay}
                      onChange={(e) =>
                        syncAnswersAndAppliances({
                          ...answers,
                          acHoursPerDay: parseFloat(e.target.value) || 1,
                        })
                      }
                      className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Temperature Setting */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {answers.acMode === 'heating' ? 'درجة حرارة التدفئة المضبوطة:' : 'درجة حرارة الترموستات المضبوطة:'}
                      </span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        {answers.acTempSetting}°C{' '}
                        {answers.acMode === 'heating'
                          ? answers.acTempSetting === 20
                            ? '(القياسي الموفر شتاءً)'
                            : answers.acTempSetting > 20
                            ? '(استهلاك أعلى)'
                            : '(توفير إضافي)'
                          : answers.acTempSetting === 24
                          ? '(القياسي الموفر)'
                          : answers.acTempSetting < 24
                          ? '(استهلاك أعلى)'
                          : '(توفير إضافي)'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={answers.acMode === 'heating' ? 16 : 18}
                      max={answers.acMode === 'heating' ? 26 : 28}
                      step={1}
                      value={answers.acTempSetting}
                      onChange={(e) =>
                        syncAnswersAndAppliances({
                          ...answers,
                          acTempSetting: parseInt(e.target.value, 10) || (answers.acMode === 'heating' ? 20 : 24),
                        })
                      }
                      className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Count, Days/Week & Inverter Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">العدد:</span>
                      {[1, 2, 3, 4].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => syncAnswersAndAppliances({ ...answers, acCount: cnt })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                            answers.acCount === cnt ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">أيام/أسبوع:</span>
                      <input
                        type="number"
                        min={1}
                        max={7}
                        value={answers.acDaysPerWeek}
                        onChange={(e) =>
                          syncAnswersAndAppliances({
                            ...answers,
                            acDaysPerWeek: Math.min(7, Math.max(1, parseInt(e.target.value, 10) || 1)),
                          })
                        }
                        className={`w-14 ${INPUT_CLS} px-2 py-1 text-center font-mono text-xs`}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        syncAnswersAndAppliances({
                          ...answers,
                          acIsInverter: !answers.acIsInverter,
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                        answers.acIsInverter
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-400 font-bold'
                          : CHIP_IDLE_CLS
                      }`}
                    >
                      {answers.acIsInverter ? '✓ انفرتر موفر (-35%)' : 'تحويل إلى انفرتر (موفر)'}
                    </button>
                  </div>

                  {/* Optional Space Heater Toggle when AC is active */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      هل تستخدم أيضاً مدفأة كهربائية شتوية في غرفة أخرى؟
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        syncAnswersAndAppliances({
                          ...answers,
                          hasSpaceHeater: !answers.hasSpaceHeater,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                        answers.hasSpaceHeater ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                      }`}
                    >
                      {answers.hasSpaceHeater ? '✓ مدفأة شتوية مضافة' : '+ إضافة مدفأة شتوية'}
                    </button>
                  </div>

                  {acImpact && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-600 dark:text-slate-400">
                          تكلفة تشغيل المكيف وحده (استهلاك + ضرائب):
                        </span>
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          {acImpact.standaloneVariableMonthlyCost.toFixed(country.decimalPlaces)} {country.currencySymbol} / شهر
                          {(isTunisia || isAlgeria) && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              {' '}({acImpact.standaloneVariablePeriodicCost.toFixed(country.decimalPlaces)} {country.currencySymbol}{' '}
                              {isAlgeria ? 'في 3 أشهر' : 'في شهرين'})
                            </span>
                          )}
                        </span>
                      </div>
                      {acImpact.hasOtherUsage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-slate-500 dark:text-slate-400">الأثر الفعلي على فاتورتك الحالية:</span>
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            +{acImpact.marginalMonthlyCost.toFixed(country.decimalPlaces)} {country.currencySymbol}/شهر
                          </span>
                        </div>
                      )}
                      {acImpact.tierShifted && (
                        <div className="flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300 pt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            ملاحظة: إضافة المكيف رفعت استهلاك المنزل إلى {acImpact.newTierName.split('(')[0].trim()}، مما يرفع تسعيرة الاستهلاك.
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Winter Electric Space Heater Parameters Panel */}
              {answers.hasSpaceHeater && (
                <div className={`${PANEL_CLS} p-4 space-y-4`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
                      <Flame className="w-4 h-4" />
                      <span className="text-xs font-bold">إعدادات المدفأة الكهربائية الشتوية (شوفاج / دفاية)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => syncAnswersAndAppliances({ ...answers, hasSpaceHeater: false })}
                      className="text-[11px] text-slate-500 hover:text-rose-500 transition-colors"
                    >
                      إلغاء المدفأة
                    </button>
                  </div>

                  {/* Wattage (from appliance label: 1000W - 2500W) */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">قدرة المدفأة (المكتوبة على الملصق):</span>
                      <span className="font-mono text-amber-600 dark:text-amber-400 font-bold tabular-nums">
                        {answers.spaceHeaterWatts ?? 1500} واط ({((answers.spaceHeaterWatts ?? 1500) / 1000).toFixed(1)} kW)
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'halogen_1000', watts: 1000, label: '1000 واط (1 kW)' },
                          { id: 'oil_1500', watts: 1500, label: '1500 واط (1.5 kW)' },
                          { id: 'oil_2000', watts: 2000, label: '2000 واط (2 kW)' },
                          { id: 'heater_2500', watts: 2500, label: '2500 واط (2.5 kW)' },
                        ] as { id: SpaceHeaterType; watts: number; label: string }[]
                      ).map((ht) => (
                        <button
                          key={ht.id}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({
                              ...answers,
                              spaceHeaterType: ht.id,
                              spaceHeaterWatts: ht.watts,
                            })
                          }
                          className={`py-2 px-2 rounded-lg text-xs font-mono border transition-colors ${
                            (answers.spaceHeaterWatts ?? 1500) === ht.watts ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {ht.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Thermostat control (reduces consumption by 30% - 50%) */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">منظم الحرارة (الترموستات):</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
                        {(answers.spaceHeaterDutyCycle ?? 0.6) >= 0.99
                          ? 'تشغيل مستمر (100%)'
                          : `توفير ~${Math.round((1 - (answers.spaceHeaterDutyCycle ?? 0.6)) * 100)}%`}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { duty: 1.0, label: 'بدون ترموستات (100% مستمر)' },
                        { duty: 0.6, label: 'بترموستات (-40% زيتية/سيراميك)' },
                        { duty: 0.5, label: 'بترموستات (-50% عزل جيد)' },
                      ].map((th) => (
                        <button
                          key={th.duty}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({
                              ...answers,
                              spaceHeaterDutyCycle: th.duty,
                            })
                          }
                          className={`py-2 px-2 rounded-lg text-xs border transition-colors ${
                            Math.abs((answers.spaceHeaterDutyCycle ?? 0.6) - th.duty) < 0.06
                              ? CHIP_ACTIVE_CLS
                              : CHIP_IDLE_CLS
                          }`}
                        >
                          {th.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hours per day + Quick 3h / 6h / 8h */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">ساعات التشغيل اليومية:</span>
                      <div className="flex items-center gap-1.5">
                        {[3, 6, 8].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() =>
                              syncAnswersAndAppliances({
                                ...answers,
                                spaceHeaterHoursPerDay: h,
                              })
                            }
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono border transition-colors ${
                              (answers.spaceHeaterHoursPerDay ?? 3) === h ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                            }`}
                          >
                            {h} س
                          </button>
                        ))}
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums mr-1">
                          {answers.spaceHeaterHoursPerDay ?? 3} ساعة/يوم
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={14}
                      step={0.5}
                      value={answers.spaceHeaterHoursPerDay ?? 3}
                      onChange={(e) =>
                        syncAnswersAndAppliances({
                          ...answers,
                          spaceHeaterHoursPerDay: parseFloat(e.target.value) || 1,
                        })
                      }
                      className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Count & Days/Week */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">عدد المدافئ:</span>
                      {[1, 2, 3].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => syncAnswersAndAppliances({ ...answers, spaceHeaterCount: cnt })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                            (answers.spaceHeaterCount ?? 1) === cnt ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">أيام/أسبوع:</span>
                      <input
                        type="number"
                        min={1}
                        max={7}
                        value={answers.spaceHeaterDaysPerWeek ?? 7}
                        onChange={(e) =>
                          syncAnswersAndAppliances({
                            ...answers,
                            spaceHeaterDaysPerWeek: Math.min(7, Math.max(1, parseInt(e.target.value, 10) || 1)),
                          })
                        }
                        className={`w-14 ${INPUT_CLS} px-2 py-1 text-center font-mono text-xs`}
                      />
                    </div>
                  </div>

                  {spaceHeaterImpact && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pb-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-500 dark:text-slate-400">
                          الاستهلاك التقديري (القدرة × الساعات × الشهر):
                        </span>
                        <span className="font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                          ~{Math.round(spaceHeaterImpact.monthlyKwh)} ك.و.س/شهر
                          {(answers.spaceHeaterDutyCycle ?? 0.6) < 0.99 && (
                            <span className="text-emerald-600 dark:text-emerald-400 font-normal">
                              {' '}(بدل {Math.round(spaceHeaterImpact.monthlyKwh / (answers.spaceHeaterDutyCycle ?? 0.6))} ك.و.س بدون ترموستات)
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-600 dark:text-slate-400">
                          تكلفة تشغيل المدفأة وحدها (استهلاك + ضرائب):
                        </span>
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          {spaceHeaterImpact.standaloneVariableMonthlyCost.toFixed(country.decimalPlaces)} {country.currencySymbol} / شهر
                          {(isTunisia || isAlgeria) && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              {' '}({spaceHeaterImpact.standaloneVariablePeriodicCost.toFixed(country.decimalPlaces)} {country.currencySymbol}{' '}
                              {isAlgeria ? 'في 3 أشهر' : 'في شهرين'})
                            </span>
                          )}
                        </span>
                      </div>
                      {spaceHeaterImpact.hasOtherUsage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-slate-500 dark:text-slate-400">الأثر الفعلي على فاتورتك الحالية:</span>
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            +{spaceHeaterImpact.marginalMonthlyCost.toFixed(country.decimalPlaces)} {country.currencySymbol}/شهر
                          </span>
                        </div>
                      )}
                      {spaceHeaterImpact.tierShifted && (
                        <div className="flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300 pt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            ملاحظة: تشغيل المدفأة الكهربائية رفع استهلاك المنزل إلى {spaceHeaterImpact.newTierName.split('(')[0].trim()}، مما يرفع تسعيرة الاستهلاك.
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {(answers.acPreset !== 'none' || answers.hasSpaceHeater) && (
                <button
                  type="button"
                  onClick={() => setStep('fridge')}
                  className={`${PRIMARY_BTN_CLS} mt-2`}
                >
                  <span>التالي: الثلاجة والمجمد</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* STEP 5B: FRIDGE & FREEZER WITH FULL PARAMETERS */}
          {step === 'fridge' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <Refrigerator className="w-5 h-5" />
                  <span className="text-xs font-semibold">السؤال 2 من 5 — التبريد المنزلي</span>
                </div>
                {answers.fridgePreset !== 'none' && (
                  <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                    ~{Math.round(getCategoryMonthlyKwh(['refrigeration']))} ك.و.س/شهر
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                ما نوع الثلاجة الموجودة في المنزل؟
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختر الفئة الأساسية، ثم اضبط السعة، فئة كفاءة الطاقة، حرارة الجو، وعدد المجمدات.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'none' as FridgePreset, title: 'لا توجد ثلاجة حالياً', sub: '0 ك.و.س' },
                  { id: 'standard' as FridgePreset, title: 'ثلاجة عائلية متوسطة (350 لتر)', sub: '140 واط متوسط · تشغيل دائم 24 س' },
                  { id: 'large' as FridgePreset, title: 'ثلاجة كبيرة Side-by-Side (550 لتر)', sub: '210 واط متوسط · ببابين' },
                  { id: 'with_freezer' as FridgePreset, title: 'ثلاجة + مجمد إضافي (ديب فريزر)', sub: 'تبريد مضاعف للعائلات' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectFridgePreset(opt.id)}
                    className={`p-3.5 rounded-xl border text-right transition-all ${
                      answers.fridgePreset === opt.id ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{opt.sub}</div>
                  </button>
                ))}
              </div>

              {answers.fridgePreset !== 'none' && (
                <div className={`${PANEL_CLS} p-4 space-y-4`}>
                  {/* Fridge Wattage / Size */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">قدرة وحجم الثلاجة (واط):</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">{answers.fridgeWatts} واط</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                      {[
                        { w: 70, label: 'صغيرة (70W)' },
                        { w: 140, label: 'عائلية (140W)' },
                        { w: 160, label: 'نو فروست (160W)' },
                        { w: 210, label: 'كبيرة (210W)' },
                      ].map((sz) => (
                        <button
                          key={sz.w}
                          type="button"
                          onClick={() => syncAnswersAndAppliances({ ...answers, fridgeWatts: sz.w })}
                          className={`py-2 px-2 rounded-lg text-xs border transition-colors ${
                            answers.fridgeWatts === sz.w ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={300}
                      step={10}
                      value={answers.fridgeWatts}
                      onChange={(e) =>
                        syncAnswersAndAppliances({
                          ...answers,
                          fridgeWatts: parseInt(e.target.value, 10) || 140,
                        })
                      }
                      className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Energy Efficiency Class */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">فئة كفاءة الطاقة (ملصق الطاقة):</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{answers.fridgeEnergyClass}</span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {(['A+++', 'A++', 'A+', 'A', 'B', 'C'] as const).map((cls) => (
                        <button
                          key={cls}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, fridgeEnergyClass: cls })
                          }
                          className={`py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                            answers.fridgeEnergyClass === cls
                              ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-400 font-bold'
                              : CHIP_IDLE_CLS
                          }`}
                        >
                          {cls}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ambient Season / Compressor Duty Cycle */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">جهد الضاغط حسب الفصل / الحرارة المحيطة:</span>
                      <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                        {Math.round(answers.fridgeDutyCycle * 100)}% من اليوم
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: 0.25, label: 'شتاء معتدل (25%)' },
                        { val: 0.32, label: 'فصل عادي (32%)' },
                        { val: 0.40, label: 'صيف حار (40%)' },
                      ].map((d) => (
                        <button
                          key={d.val}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, fridgeDutyCycle: d.val })
                          }
                          className={`py-2 px-2 rounded-lg text-xs border transition-colors ${
                            Math.abs(answers.fridgeDutyCycle - d.val) < 0.02 ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Count & Extra Freezer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">عدد الثلاجات:</span>
                      {[1, 2].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => syncAnswersAndAppliances({ ...answers, fridgeCount: cnt })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                            answers.fridgeCount === cnt ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">مجمد إضافي (فريزر):</span>
                      {[0, 1, 2].map((fCnt) => (
                        <button
                          key={fCnt}
                          type="button"
                          onClick={() => syncAnswersAndAppliances({ ...answers, freezerCount: fCnt })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                            answers.freezerCount === fCnt ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {fCnt === 0 ? 'لا' : fCnt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('washer')}
                    className={`${PRIMARY_BTN_CLS} mt-2`}
                  >
                    <span>التالي: غسالة الملابس</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 5C: WASHER WITH FULL PARAMETERS */}
          {step === 'washer' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <Shirt className="w-5 h-5" />
                  <span className="text-xs font-semibold">السؤال 3 من 5 — الغسيل</span>
                </div>
                {answers.washerPreset !== 'none' && (
                  <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                    ~{Math.round(getCategoryMonthlyKwh(['laundry']))} ك.و.س/شهر
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                كم مرة تستخدم غسالة الملابس أسبوعياً، وبأي درجة حرارة؟
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختر النمط الأقرب، ثم عدّل عدد الغسلات الأسبوعية ودرجة حرارة الماء ومدة الدورة والقدرة.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'none' as WasherPreset, title: 'لا أستخدم غسالة كهربائية', sub: '0 ك.و.س' },
                  { id: 'eco_cold' as WasherPreset, title: 'استخدام موفر (مرتان · ماء بارد)', sub: 'غسيل 30°C اقتصادي' },
                  { id: 'normal_40' as WasherPreset, title: 'استخدام عادي (3 مرات · 40°C)', sub: 'استخدام عائلي معتدل' },
                  { id: 'heavy_60' as WasherPreset, title: 'استخدام مكثف (5 مرات · 60°C)', sub: 'ماء ساخن وغسلات متكررة' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectWasherPreset(opt.id)}
                    className={`p-3.5 rounded-xl border text-right transition-all ${
                      answers.washerPreset === opt.id ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{opt.sub}</div>
                  </button>
                ))}
              </div>

              {answers.washerPreset !== 'none' && (
                <div className={`${PANEL_CLS} p-4 space-y-4`}>
                  {/* Cycles per week */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">عدد الغسلات في الأسبوع:</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        {answers.washerCyclesPerWeek} غسلات / أسبوع
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={7}
                      step={1}
                      value={answers.washerCyclesPerWeek}
                      onChange={(e) =>
                        syncAnswersAndAppliances({
                          ...answers,
                          washerCyclesPerWeek: parseInt(e.target.value, 10) || 1,
                        })
                      }
                      className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Water Temperature */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">درجة حرارة الماء في الغسيل:</span>
                      <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                        {answers.washerWashTemp === 'cold' ? 'بارد 30°C (موفر)' : answers.washerWashTemp}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { val: 'cold' as const, label: 'بارد 30°C (موفر)' },
                        { val: '40c' as const, label: 'دافئ 40°C' },
                        { val: '60c' as const, label: 'ساخن 60°C' },
                        { val: '90c' as const, label: 'غلي 90°C' },
                      ].map((t) => (
                        <button
                          key={t.val}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, washerWashTemp: t.val })
                          }
                          className={`py-2 px-2 rounded-lg text-xs border transition-colors ${
                            answers.washerWashTemp === t.val ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cycle Duration & Wattage */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1.5">مدة الغسلة الواحدة:</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[1, 1.5, 2].map((hr) => (
                          <button
                            key={hr}
                            type="button"
                            onClick={() =>
                              syncAnswersAndAppliances({ ...answers, washerHoursPerCycle: hr })
                            }
                            className={`py-1.5 rounded-lg text-xs font-mono border ${
                              answers.washerHoursPerCycle === hr ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                            }`}
                          >
                            {hr} س
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1.5">قدرة الغسالة (واط):</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[1500, 1800, 2200].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() =>
                              syncAnswersAndAppliances({ ...answers, washerWatts: w })
                            }
                            className={`py-1.5 rounded-lg text-xs font-mono border ${
                              answers.washerWatts === w ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                            }`}
                          >
                            {w}W
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('water_heater')}
                    className={`${PRIMARY_BTN_CLS} mt-2`}
                  >
                    <span>التالي: سخان الماء</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 5D: WATER HEATER WITH FULL PARAMETERS */}
          {step === 'water_heater' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <Droplets className="w-5 h-5" />
                  <span className="text-xs font-semibold">السؤال 4 من 5 — تسخين المياه</span>
                </div>
                {answers.waterHeaterPreset !== 'none' && (
                  <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                    ~{Math.round(getCategoryMonthlyKwh(['water_heating']))} ك.و.س/شهر
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                هل تعتمد على سخان ماء كهربائي (Chauffe-eau électrique)؟
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                في فصل الشتاء يعمل السخان لمدة أطول بسبب برودة المياه؛ اختر نمط الاستخدام ثم خصّص سعة السخان وساعات التسخين.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'none' as WaterHeaterPreset, title: 'لا (أستخدم الغاز أو سخان شمسي)', sub: '0 ك.و.س كهرباء' },
                  { id: 'light' as WaterHeaterPreset, title: 'سخان كهربائي — ساعة يومياً', sub: 'استخدام خفيف بمؤقت' },
                  { id: 'medium' as WaterHeaterPreset, title: 'سخان كهربائي — ساعة ونصف يومياً', sub: 'عائلة متوسطة' },
                  { id: 'heavy' as WaterHeaterPreset, title: 'سخان كهربائي — يعمل بكثافة (3 س+)', sub: 'عائلة كبيرة أو تشغيل مستمر' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectWaterHeaterPreset(opt.id)}
                    className={`p-3.5 rounded-xl border text-right transition-all ${
                      answers.waterHeaterPreset === opt.id ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{opt.sub}</div>
                  </button>
                ))}
              </div>

              {answers.waterHeaterPreset !== 'none' && (
                <div className={`${PANEL_CLS} p-4 space-y-4`}>
                  {/* Capacity / Wattage */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">سعة وقدرة السخان (واط):</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">{answers.waterHeaterWatts} واط</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { w: 1200, label: '50 لتر (1200W)' },
                        { w: 1500, label: '80 لتر (1500W)' },
                        { w: 2000, label: '100 لتر (2000W)' },
                        { w: 2500, label: '150 لتر (2500W)' },
                      ].map((sz) => (
                        <button
                          key={sz.w}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, waterHeaterWatts: sz.w })
                          }
                          className={`py-2 px-2 rounded-lg text-xs border transition-colors ${
                            answers.waterHeaterWatts === sz.w ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hours per day */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">ساعات التسخين الفعلي يومياً:</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        {answers.waterHeaterHoursPerDay} ساعة / يوم
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={answers.waterHeaterHoursPerDay}
                      onChange={(e) =>
                        syncAnswersAndAppliances({
                          ...answers,
                          waterHeaterHoursPerDay: parseFloat(e.target.value) || 1,
                        })
                      }
                      className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Days/week & Quantity */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">عدد السخانات:</span>
                      {[1, 2, 3].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, waterHeaterCount: cnt })
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                            answers.waterHeaterCount === cnt ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">أيام التشغيل بالأسبوع:</span>
                      <input
                        type="number"
                        min={1}
                        max={7}
                        value={answers.waterHeaterDaysPerWeek}
                        onChange={(e) =>
                          syncAnswersAndAppliances({
                            ...answers,
                            waterHeaterDaysPerWeek: Math.min(7, Math.max(1, parseInt(e.target.value, 10) || 1)),
                          })
                        }
                        className={`w-14 ${INPUT_CLS} px-2 py-1 text-center font-mono text-xs`}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateToStep('home_basics')}
                    className={`${PRIMARY_BTN_CLS} mt-2`}
                  >
                    <span>التالي: الإنارة والتلفاز والمطبخ</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 5E: HOME BASICS & KITCHEN WITH GRANULAR PARAMETERS */}
          {step === 'home_basics' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <Home className="w-5 h-5" />
                  <span className="text-xs font-semibold">السؤال 5 من 5 — الإنارة والتلفاز والمطبخ</span>
                </div>
                <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  ~{Math.round(getCategoryMonthlyKwh(['lighting', 'electronics', 'kitchen', 'other']))} ك.و.س/شهر
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                حدّد الإنارة والتلفاز وأجهزة المطبخ المستخدمة في منزلك
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                يمكنك اختيار نمط سريع ثم تعديل الإنارة والشاشات وتفعيل كل جهاز إضافي بساعاته الخاصة.
              </p>

              {/* Quick Start Presets */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light' as HomeBasicsPreset, title: 'نمط بسيط', sub: 'إنارة + تلفاز + واي فاي' },
                  { id: 'medium' as HomeBasicsPreset, title: 'نمط متوسط', sub: '+ غلاية ومكواة' },
                  { id: 'heavy' as HomeBasicsPreset, title: 'نمط مكثف', sub: '+ فرن وحاسوب وقلاية' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectHomeBasicsPreset(opt.id)}
                    className={`p-2.5 rounded-xl border text-right transition-all ${
                      answers.homeBasicsPreset === opt.id ? OPTION_ACTIVE_CLS : OPTION_IDLE_CLS
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.sub}</div>
                  </button>
                ))}
              </div>

              {/* Granular Controls Panel */}
              <div className={`${PANEL_CLS} p-4 space-y-4`}>
                
                {/* 1. Lighting */}
                <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>إنارة المنزل (الواط الإجمالي × الساعات):</span>
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                      {answers.lightingWatts}W · {answers.lightingHoursPerDay} س/يوم
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">قدرة الإنارة (مجموع المصابيح):</span>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[0, 30, 60, 100, 150].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => syncAnswersAndAppliances({ ...answers, includeHomeBasics: true, lightingWatts: w })}
                            className={`py-1.5 rounded-lg text-xs font-mono border ${
                              answers.lightingWatts === w ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                            }`}
                          >
                            {w === 0 ? 'لا' : `${w}W`}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                        ساعات الإنارة يومياً ({answers.lightingHoursPerDay} س):
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={14}
                        step={1}
                        value={answers.lightingHoursPerDay}
                        onChange={(e) =>
                          syncAnswersAndAppliances({
                            ...answers,
                            lightingHoursPerDay: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer mt-1.5"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. TV & Router */}
                <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Tv className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>التلفاز والواي فاي:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        syncAnswersAndAppliances({ ...answers, hasWifiRouter: !answers.hasWifiRouter })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs border flex items-center gap-1.5 transition-colors ${
                        answers.hasWifiRouter ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                      }`}
                    >
                      <Wifi className="w-3.5 h-3.5" />
                      <span>{answers.hasWifiRouter ? '✓ راوتر واي فاي (24س)' : 'بدون راوتر'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">عدد أجهزة التلفاز:</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0, 1, 2, 3].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => syncAnswersAndAppliances({ ...answers, tvCount: cnt })}
                            className={`py-1.5 rounded-lg text-xs font-mono border ${
                              answers.tvCount === cnt ? CHIP_ACTIVE_CLS : CHIP_IDLE_CLS
                            }`}
                          >
                            {cnt === 0 ? 'لا' : cnt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                        ساعات المشاهدة يومياً ({answers.tvHoursPerDay} س):
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={16}
                        step={1}
                        disabled={answers.tvCount === 0}
                        value={answers.tvHoursPerDay}
                        onChange={(e) =>
                          syncAnswersAndAppliances({
                            ...answers,
                            tvHoursPerDay: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="w-full accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer mt-1.5 disabled:opacity-40"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Kitchen & Household Extras */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    أجهزة المطبخ والعمل الإضافية (فعّل ما تستخدمه وعدّل مدته):
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {/* Kettle / Microwave */}
                    <div className={`p-2.5 rounded-xl border transition-colors ${answers.hasKettleMicrowave ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, hasKettleMicrowave: !answers.hasKettleMicrowave })
                          }
                          className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-right"
                        >
                          <Coffee className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>غلاية / ميكروويف (1500W)</span>
                        </button>
                        <input
                          type="checkbox"
                          checked={answers.hasKettleMicrowave}
                          onChange={(e) =>
                            syncAnswersAndAppliances({ ...answers, hasKettleMicrowave: e.target.checked })
                          }
                          className="accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      {answers.hasKettleMicrowave && (
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>الاستخدام اليومي:</span>
                          <select
                            value={answers.kettleHoursPerDay}
                            onChange={(e) =>
                              syncAnswersAndAppliances({ ...answers, kettleHoursPerDay: parseFloat(e.target.value) })
                            }
                            className={`${INPUT_CLS} px-2 py-0.5 text-xs font-mono`}
                          >
                            <option value={0.1}>5 دقائق</option>
                            <option value={0.17}>10 دقائق</option>
                            <option value={0.25}>15 دقيقة</option>
                            <option value={0.5}>30 دقيقة</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Electric Oven */}
                    <div className={`p-2.5 rounded-xl border transition-colors ${answers.hasElectricOven ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, hasElectricOven: !answers.hasElectricOven })
                          }
                          className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-right"
                        >
                          <ChefHat className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>فرن كهربائي (2200W)</span>
                        </button>
                        <input
                          type="checkbox"
                          checked={answers.hasElectricOven}
                          onChange={(e) =>
                            syncAnswersAndAppliances({ ...answers, hasElectricOven: e.target.checked })
                          }
                          className="accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      {answers.hasElectricOven && (
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>مرات بالأسبوع:</span>
                          <select
                            value={answers.ovenDaysPerWeek}
                            onChange={(e) =>
                              syncAnswersAndAppliances({ ...answers, ovenDaysPerWeek: parseInt(e.target.value, 10) })
                            }
                            className={`${INPUT_CLS} px-2 py-0.5 text-xs font-mono`}
                          >
                            {[1, 2, 3, 4, 5, 7].map((d) => (
                              <option key={d} value={d}>{d} أيام</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Air Fryer */}
                    <div className={`p-2.5 rounded-xl border transition-colors ${answers.hasAirFryer ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, hasAirFryer: !answers.hasAirFryer })
                          }
                          className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-right"
                        >
                          <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>قلاية هوائية (1600W)</span>
                        </button>
                        <input
                          type="checkbox"
                          checked={answers.hasAirFryer}
                          onChange={(e) =>
                            syncAnswersAndAppliances({ ...answers, hasAirFryer: e.target.checked })
                          }
                          className="accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      {answers.hasAirFryer && (
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>مرات بالأسبوع:</span>
                          <select
                            value={answers.airFryerDaysPerWeek}
                            onChange={(e) =>
                              syncAnswersAndAppliances({ ...answers, airFryerDaysPerWeek: parseInt(e.target.value, 10) })
                            }
                            className={`${INPUT_CLS} px-2 py-0.5 text-xs font-mono`}
                          >
                            {[1, 2, 3, 5, 7].map((d) => (
                              <option key={d} value={d}>{d} أيام</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Steam Iron */}
                    <div className={`p-2.5 rounded-xl border transition-colors ${answers.hasIron ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, hasIron: !answers.hasIron })
                          }
                          className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-right"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>مكواة ملابس (1800W)</span>
                        </button>
                        <input
                          type="checkbox"
                          checked={answers.hasIron}
                          onChange={(e) =>
                            syncAnswersAndAppliances({ ...answers, hasIron: e.target.checked })
                          }
                          className="accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      {answers.hasIron && (
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>مرات بالأسبوع:</span>
                          <select
                            value={answers.ironDaysPerWeek}
                            onChange={(e) =>
                              syncAnswersAndAppliances({ ...answers, ironDaysPerWeek: parseInt(e.target.value, 10) })
                            }
                            className={`${INPUT_CLS} px-2 py-0.5 text-xs font-mono`}
                          >
                            {[1, 2, 3, 5].map((d) => (
                              <option key={d} value={d}>{d} أيام</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Desktop/Gaming PC */}
                    <div className={`p-2.5 rounded-xl border transition-colors ${answers.hasComputer ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, hasComputer: !answers.hasComputer })
                          }
                          className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-right"
                        >
                          <Monitor className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          <span>كمبيوتر عمل / ألعاب (180W)</span>
                        </button>
                        <input
                          type="checkbox"
                          checked={answers.hasComputer}
                          onChange={(e) =>
                            syncAnswersAndAppliances({ ...answers, hasComputer: e.target.checked })
                          }
                          className="accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      {answers.hasComputer && (
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>ساعات يومياً:</span>
                          <select
                            value={answers.computerHoursPerDay}
                            onChange={(e) =>
                              syncAnswersAndAppliances({ ...answers, computerHoursPerDay: parseInt(e.target.value, 10) })
                            }
                            className={`${INPUT_CLS} px-2 py-0.5 text-xs font-mono`}
                          >
                            {[2, 4, 6, 8, 10].map((h) => (
                              <option key={h} value={h}>{h} ساعات</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Water Pump */}
                    <div className={`p-2.5 rounded-xl border transition-colors ${answers.hasWaterPump ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            syncAnswersAndAppliances({ ...answers, hasWaterPump: !answers.hasWaterPump })
                          }
                          className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-right"
                        >
                          <Droplets className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          <span>مضخة ماء منزلية (500W)</span>
                        </button>
                        <input
                          type="checkbox"
                          checked={answers.hasWaterPump}
                          onChange={(e) =>
                            syncAnswersAndAppliances({ ...answers, hasWaterPump: e.target.checked })
                          }
                          className="accent-amber-500 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      {answers.hasWaterPump && (
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>ساعات يومياً:</span>
                          <select
                            value={answers.waterPumpHoursPerDay}
                            onChange={(e) =>
                              syncAnswersAndAppliances({ ...answers, waterPumpHoursPerDay: parseFloat(e.target.value) })
                            }
                            className={`${INPUT_CLS} px-2 py-0.5 text-xs font-mono`}
                          >
                            <option value={0.25}>15 دقيقة</option>
                            <option value={0.5}>30 دقيقة</option>
                            <option value={1}>1 ساعة</option>
                            <option value={2}>2 ساعة</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep(answers.scope === 'both' ? 'gas_usage' : 'result')}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <span>
                  {answers.scope === 'both' ? 'التالي: استهلاك الغاز' : 'عرض الفاتورة التقديرية المفصلة والتفسير'}
                </span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 6: GAS USAGE */}
          {step === 'gas_usage' && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
                <Flame className="w-5 h-5" />
                <span className="text-xs font-semibold">استهلاك الغاز المنزلي</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {isMorocco
                  ? 'كم قنينة غاز بوتان (البوطا) تستهلكها شهرياً؟'
                  : isLibya
                  ? 'كم أسطوانة غاز طهي (البريقة) تستهلكها شهرياً؟'
                  : 'كم يبلغ معدل استهلاكك الشهري للغاز الطبيعي؟'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isMorocco
                  ? 'اختر نمط الاستخدام أو حدد عدد القنينات بالأسعار المدعومة رسمياً (50 درهم للكبيرة / 12.50 درهم للصغيرة).'
                  : isLibya
                  ? 'اختر نمط الاستخدام أو حدد عدد الأسطوانات بالسعر الرسمي المدعوم (3.000 د.ل لأسطوانة 15 كغ و2.000 د.ل لأسطوانة 5 كغ).'
                  : isAlgeria
                  ? 'يُقاس العداد بالمتر المكعب شهرياً ويُحوّل في فاتورة سونلغاز الثلاثية إلى ثرمية (Thermies).'
                  : 'اختر نمط استخدامك للغاز الطبيعي ليتم احتسابه وفق شرائح STEG BP1.'}
              </p>

              {isMorocco || isLibya ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(isLibya
                      ? [
                          { title: 'طهي فقط', b12: 1, b3: 0, sub: '1 أسطوانة 15 كغ (3.000 د.ل)' },
                          { title: 'طهي + سخان ماء', b12: 2, b3: 0, sub: '2 أسطوانة 15 كغ (6.000 د.ل)' },
                          { title: 'استهلاك مكثف', b12: 3, b3: 1, sub: '3 كبيرة + 1 صغيرة (11.000 د.ل)' },
                        ]
                      : [
                          { title: 'طهي فقط', b12: 1, b3: 0, sub: '1 بوطا 12 كغ (50 درهم)' },
                          { title: 'طهي + شوفو', b12: 2, b3: 0, sub: '2 بوطا 12 كغ (100 درهم)' },
                          { title: 'شتاء ومكثف', b12: 3, b3: 1, sub: '3 كبيرة + 1 صغيرة (162.5 درهم)' },
                        ]
                    ).map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          onSetGasEnabled(true);
                          onChangeBottleCount12kg(p.b12);
                          onChangeBottleCount3kg(p.b3);
                        }}
                        className={`p-3 rounded-xl border text-right transition-all ${
                          bottleCount12kg === p.b12 && bottleCount3kg === p.b3
                            ? 'bg-orange-50 dark:bg-orange-500/15 border-orange-500 text-slate-900 dark:text-white font-bold shadow-2xs'
                            : OPTION_IDLE_CLS
                        }`}
                      >
                        <div className="text-xs font-bold">{p.title}</div>
                        <div className="text-[11px] text-orange-600 dark:text-orange-400 font-mono mt-1">{p.sub}</div>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className={`${PANEL_CLS} p-3.5 flex items-center justify-between`}>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {isLibya ? 'أسطوانة 15 كغ' : 'بوطا كبيرة 12 كغ'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {isLibya ? '3.000 د.ل / شهر' : '50.00 د.م / شهر'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSetGasEnabled(true);
                            onChangeBottleCount12kg(Math.max(0, bottleCount12kg - 1));
                          }}
                          className="w-9 h-9 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white flex items-center justify-center"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-7 text-center font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {bottleCount12kg}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onSetGasEnabled(true);
                            onChangeBottleCount12kg(bottleCount12kg + 1);
                          }}
                          className="w-9 h-9 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className={`${PANEL_CLS} p-3.5 flex items-center justify-between`}>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {isLibya ? 'أسطوانة 5 كغ' : 'بوطا صغيرة 3 كغ'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {isLibya ? '2.000 د.ل / شهر' : '12.50 د.م / شهر'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSetGasEnabled(true);
                            onChangeBottleCount3kg(Math.max(0, bottleCount3kg - 1));
                          }}
                          className="w-9 h-9 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white flex items-center justify-center"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-7 text-center font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {bottleCount3kg}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onSetGasEnabled(true);
                            onChangeBottleCount3kg(bottleCount3kg + 1);
                          }}
                          className="w-9 h-9 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { title: 'طهي فقط (المطبخ)', m3: 15, sub: '15 م³ / شهر' },
                      { title: 'طهي + سخان ماء', m3: 40, sub: '40 م³ / شهر' },
                      { title: 'طهي + تدفئة شتوية', m3: 120, sub: '120 م³ / شهر' },
                    ].map((p) => (
                      <button
                        key={p.m3}
                        type="button"
                        onClick={() => {
                          onSetGasEnabled(true);
                          onChangeGasM3(p.m3);
                        }}
                        className={`p-3 rounded-xl border text-right transition-all ${
                          gasM3Monthly === p.m3
                            ? 'bg-orange-50 dark:bg-orange-500/15 border-orange-500 text-slate-900 dark:text-white font-bold shadow-2xs'
                            : OPTION_IDLE_CLS
                        }`}
                      >
                        <div className="text-xs font-bold">{p.title}</div>
                        <div className="text-[11px] text-orange-600 dark:text-orange-400 font-mono mt-1">{p.sub}</div>
                      </button>
                    ))}
                  </div>

                  <div className={`${PANEL_CLS} p-4 space-y-2.5`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">أو حدد الاستهلاك الشهري بدقة (م³):</span>
                      <span className="font-mono font-bold text-orange-600 dark:text-orange-400 text-sm tabular-nums">
                        {gasM3Monthly} م³ / شهر
                        {isAlgeria ? ` (≈ ${Math.round(gasM3Monthly * 3 * 9.8)} ثرمية/ثلاثي)` : ''}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={250}
                      step={1}
                      value={gasM3Monthly}
                      onChange={(e) => {
                        onSetGasEnabled(true);
                        onChangeGasM3(parseInt(e.target.value, 10) || 0);
                      }}
                      className="w-full accent-orange-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setStep('result')}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <span>عرض الفاتورة التقديرية المفصلة والتفسير</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Question Footer Navigation */}
          {step !== 'scope' && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={goBack}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <ArrowRight className="w-4 h-4" />
                <span>الخطوة السابقة</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة البدء</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep('result')}
                  className="px-3.5 py-2 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
                >
                  عرض النتيجة الحالية
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Bill Simulator Companion Column */}
        <div className={`lg:col-span-5 ${CARD_CLS} p-5 space-y-4 lg:sticky lg:top-20`}>
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">المعاينة الحية للفاتورة</h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {country.flag} {country.name.split('(')[0].trim()}
            </span>
          </div>

          <div className={`${PANEL_CLS} p-4 space-y-2`}>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{periodicTitle}</span>
              {(isAlgeria || isTunisia) && (
                <span className="text-[10px] font-mono bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 px-1.5 py-0.5 rounded font-semibold">
                  {isAlgeria ? '× 3 أشهر' : '× شهرين'}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                {periodicBillAmount.toFixed(country.decimalPlaces)}
              </span>
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {country.currencySymbol}
              </span>
            </div>
            {(isAlgeria || isTunisia) && (
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                المعدل الشهري: {monthlyDisplayAmount.toFixed(country.decimalPlaces)} {country.currencySymbol} / شهر
              </div>
            )}
            {calculation.totalCostMonthly > 0 && (
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>الطاقة: {calculation.energyCostMonthly.toFixed(country.decimalPlaces)} {country.currencySymbol}/شهر</span>
                <span>معاليم وضرائب: +{(calculation.totalCostMonthly - calculation.energyCostMonthly).toFixed(country.decimalPlaces)} {country.currencySymbol}/شهر</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className={`${PANEL_CLS} p-3`}>
              <div className="text-slate-500 dark:text-slate-400">استهلاك الكهرباء</div>
              <div className="text-base font-bold text-sky-600 dark:text-sky-400 font-mono tabular-nums mt-0.5">
                {Math.round(calculation.totalMonthlyKwh)} ك.و.س/شهر
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-500 font-mono mt-0.5 tabular-nums">
                {isAlgeria
                  ? `${Math.round(calculation.totalMonthlyKwh * 3)} ك.و.س في الثلاثي`
                  : isTunisia
                  ? `${Math.round(calculation.totalMonthlyKwh * 2)} ك.و.س في شهرين`
                  : `${calculation.totalDailyKwh.toFixed(1)} ك.و.س/يوم`}
              </div>
            </div>

            <div className={`${PANEL_CLS} p-3`}>
              <div className="text-slate-500 dark:text-slate-400">الشريحة / السعر</div>
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 truncate mt-1" title={calculation.currentTierName}>
                {calculation.currentTierName}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                {isTunisia
                  ? `${Math.round(calculation.appliedRatePerKwh * 1000)} مليم/ك.و.س`
                  : isLibya
                  ? `${Math.round(calculation.appliedRatePerKwh * 1000)} درهماً/ك.و.س`
                  : `${calculation.appliedRatePerKwh.toFixed(4)} ${country.currencySymbol}`}
              </div>
            </div>
          </div>

          {isGasEnabled && (
            <div className={`${PANEL_CLS} p-3 flex items-center justify-between text-xs`}>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Flame className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                <span>الغاز المدمج:</span>
              </div>
              <span className="font-mono font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                {(calculation.gasCalculation?.totalCostMonthly || 0).toFixed(country.decimalPlaces)}{' '}
                {country.currencySymbol}/شهر
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>ملخص سريع للخطوات:</span>
              <HelpCircle className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {monthlyDisplayAmount === 0
                ? 'تتغيّر الأرقام هنا تلقائياً فور اختيارك لأي جهاز أو تعديل معطياته.'
                : `تم احتساب المعاليم الرسمية وضريبة القيمة المضافة واشتراك العداد وفق نظام ${country.officialUtility || country.name}.`}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
