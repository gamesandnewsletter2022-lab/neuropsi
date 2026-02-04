
/**
 * Tabelas Normativas Exaustivas - NeuroMetric Core
 * Sistema de conversão e pontos de corte para Neuropsicologia Brasileira
 */
export const NORMATIVE_DATA: any = {
  // INTELIGÊNCIA - WAIS-IV (Protocolo Completo 10 Subtestes)
  'WAIS-IV': { 
    type: 'bateria',
    metric: 'QI',
    indices: {
      'ICV': { name: 'Compreensão Verbal', subtests: ['Semelhanças', 'Vocabulário', 'Informação'] },
      'IRP': { name: 'Raciocínio Perceptual', subtests: ['Cubos', 'Raciocínio Matricial', 'Quebra-cabeças Visuais'] },
      'IMO': { name: 'Memória Operacional', subtests: ['Dígitos', 'Aritmética'] },
      'IVP': { name: 'Velocidade de Processamento', subtests: ['Pesquisar Símbolos', 'Código'] }
    },
    subtests: { 
      'Semelhanças': { cat: 'ICV', m: 28.5, s: 6.2 }, 
      'Vocabulário': { cat: 'ICV', m: 42.1, s: 9.4 },
      'Informação': { cat: 'ICV', m: 18.2, s: 4.8 },
      'Cubos': { cat: 'IRP', m: 38.6, s: 10.1 },
      'Raciocínio Matricial': { cat: 'IRP', m: 19.4, s: 4.5 },
      'Quebra-cabeças Visuais': { cat: 'IRP', m: 16.8, s: 3.9 },
      'Dígitos': { cat: 'IMO', m: 24.3, s: 5.2 },
      'Aritmética': { cat: 'IMO', m: 14.1, s: 3.5 },
      'Pesquisar Símbolos': { cat: 'IVP', m: 34.7, s: 7.2 },
      'Código': { cat: 'IVP', m: 68.2, s: 14.5 }
    }
  },

  'Stroop': {
    type: 'subtests',
    metric: 'Z-Score',
    subtests: {
      'Parte A (Palavras)': { m: 102.5, s: 14.2 },
      'Parte B (Cores)': { m: 78.4, s: 12.1 },
      'Parte C (Interferência)': { m: 42.8, s: 9.5 }
    }
  },

  'RAVLT': {
    type: 'subtests',
    metric: 'Percentil',
    subtests: {
      'A1': { m: 6.5, s: 1.8 },
      'A2': { m: 9.2, s: 2.1 },
      'A3': { m: 10.8, s: 2.3 },
      'A4': { m: 11.9, s: 2.2 },
      'A5': { m: 12.6, s: 2.0 },
      'Soma A1-A5': { m: 51.0, s: 8.5 },
      'A7 (Evocação Tardia)': { m: 10.2, s: 2.8 },
      'Reconhecimento': { m: 13.5, s: 1.5 }
    }
  },

  'TMT': {
    type: 'subtests',
    metric: 'Z-Score',
    subtests: {
      'Parte A (Tempo seg)': { m: 32.1, s: 9.4, inverse: true },
      'Parte B (Tempo seg)': { m: 78.5, s: 22.1, inverse: true }
    }
  },

  'BDI-II': {
    type: 'scale',
    metric: 'Pontuação Total',
    cutoffs: [
      { max: 13, label: 'Mínimo' },
      { max: 19, label: 'Leve' },
      { max: 28, label: 'Moderado' },
      { max: 63, label: 'Grave' }
    ]
  }
};

export const scoringService = {
  rawToScaled: (raw: number, mean: number, sd: number) => {
    if (sd === 0) return 10;
    const z = (raw - mean) / sd;
    const scaled = Math.round(10 + (z * 3));
    return Math.max(1, Math.min(19, scaled));
  },
  
  sumToIndex: (sum: number, numSubtests: number) => {
    const expectedSum = numSubtests * 10;
    const combinedSD = Math.sqrt(numSubtests) * 3;
    const z = (sum - expectedSum) / combinedSD;
    const indexScore = Math.round(100 + (z * 15));
    return Math.max(40, Math.min(160, indexScore));
  },

  calculateZ: (raw: number, mean: number, sd: number, inverse: boolean = false) => {
    if (sd === 0) return 0;
    const z = (raw - mean) / sd;
    return parseFloat((inverse ? -z : z).toFixed(2));
  },

  calculatePercentile: (z: number) => {
    const p = 0.5 * (1 + erf(z / Math.sqrt(2)));
    return Math.round(p * 100);
  },

  getClassification: (score: number, type: 'percentile' | 'iq' | 'z' | 'scale' = 'percentile', testId?: string) => {
    if (type === 'scale' && testId) {
      const cutoffs = NORMATIVE_DATA[testId]?.cutoffs;
      if (cutoffs) {
        for (const c of cutoffs) if (score <= c.max) return c.label;
      }
    }

    let p: number;
    if (type === 'iq') p = scoringService.calculatePercentile((score - 100) / 15);
    else if (type === 'z') p = scoringService.calculatePercentile(score);
    else p = score;
    
    if (p < 2) return 'Deficitário';
    if (p < 9) return 'Limítrofe';
    if (p < 25) return 'Média Baixa';
    if (p < 75) return 'Média';
    if (p < 91) return 'Média Alta';
    if (p < 98) return 'Superior';
    return 'Muito Superior';
  }
};

function erf(x: number) {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = (x < 0) ? -1 : 1;
  x = Math.abs(x);
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}
