import type { LicenseConfig } from './types';

/**
 * Estrutura oficial dos exames teóricos da ANAC (IS 00-003H, Apêndice C,
 * em vigor desde 01/03/2025): sigla da matéria, número de questões e
 * duração em minutos de cada prova que compõe o exame.
 * MMA e CMS não são oferecidos neste simulador (bancos de questões
 * nesses arquivos não correspondem à estrutura oficial atual).
 */
export const LICENSES: LicenseConfig[] = [
  {
    code: 'PP',
    shortName: 'PP',
    fullName: 'Piloto Privado – Avião',
    dataFile: './data/pp.json',
    subjects: [
      { code: 'REG', questionCount: 20, durationMin: 30 },
      { code: 'MET', questionCount: 20, durationMin: 30 },
      { code: 'NAV', questionCount: 20, durationMin: 60 },
      { code: 'TEO', questionCount: 20, durationMin: 30 },
      { code: 'CTN', questionCount: 20, durationMin: 30 },
    ],
  },
  {
    code: 'PC',
    shortName: 'PC',
    fullName: 'Piloto Comercial – Avião (com IFR)',
    dataFile: './data/pc.json',
    subjects: [
      { code: 'REG', questionCount: 20, durationMin: 30 },
      { code: 'MET', questionCount: 20, durationMin: 35 },
      { code: 'NAV', questionCount: 20, durationMin: 100 },
      { code: 'TEO', questionCount: 20, durationMin: 30 },
      { code: 'CTN', questionCount: 20, durationMin: 30 },
    ],
  },
  {
    code: 'IFR',
    shortName: 'IFR',
    fullName: 'Habilitação de Voo por Instrumentos – Avião',
    dataFile: './data/ifr.json',
    subjects: [
      { code: 'REG', questionCount: 20, durationMin: 30 },
      { code: 'MET', questionCount: 20, durationMin: 35 },
      { code: 'NAV', questionCount: 20, durationMin: 100 },
    ],
  },
  {
    code: 'PLA',
    shortName: 'PLA',
    fullName: 'Piloto de Linha Aérea – Avião',
    dataFile: './data/pla.json',
    subjects: [
      { code: 'REG', questionCount: 10, durationMin: 30 },
      { code: 'CGA', questionCount: 10, durationMin: 30 },
      { code: 'PPB', questionCount: 10, durationMin: 30 },
      { code: 'EH', questionCount: 6, durationMin: 18 },
      { code: 'MET', questionCount: 10, durationMin: 30 },
      { code: 'NAV', questionCount: 10, durationMin: 30 },
      { code: 'PO', questionCount: 8, durationMin: 24 },
      { code: 'PV', questionCount: 10, durationMin: 30 },
      { code: 'RT', questionCount: 6, durationMin: 18 },
    ],
  },
];

/** Nota mínima de aprovação: 70% de acerto, apurado matéria por matéria. */
export const PASS_THRESHOLD_PCT = 70;

export function getLicense(code: string): LicenseConfig | undefined {
  return LICENSES.find((l) => l.code === code);
}

export function totalQuestions(license: LicenseConfig): number {
  return license.subjects.reduce((sum, s) => sum + s.questionCount, 0);
}

export function totalDurationSec(license: LicenseConfig): number {
  return license.subjects.reduce((sum, s) => sum + s.durationMin * 60, 0);
}
