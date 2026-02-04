
import { GoogleGenAI, Type, Modality } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

function cleanJSON(text: string): string {
  const match = text.match(/\{[\s\S]*\}/);
  return match ? match[0] : text;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 5, delay = 35000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const errorMsg = error.message || "";
    const isRateLimit = errorMsg.includes('429') || 
                        error.status === 429 || 
                        errorMsg.includes('RESOURCE_EXHAUSTED') ||
                        errorMsg.includes('Quota exceeded');

    if (isRateLimit && retries > 0) {
      console.warn(`[NeuroIA Quota] Limite atingido. Reescalonando em ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, Math.floor(delay * 1.5));
    }
    throw error;
  }
}

export const geminiService = {
  async parseSingleMedicalRecord(rawBlock: string) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Extraia dados clínicos do bloco abaixo e retorne APENAS um JSON válido.
        ESQUEMA:
        {
          "patient": { "name": "Nome Completo", "cpf": "000.000.000-00", "birthDate": "YYYY-MM-DD", "phone": "", "email": "" },
          "evolutions": [{ "date": "YYYY-MM-DD", "content": "Texto da evolução", "mood": 1-5, "risk": "low|medium|high" }]
        }
        DADOS BRUTOS: ${rawBlock}`,
        config: { responseMimeType: "application/json" }
      });
      try { return JSON.parse(cleanJSON(response.text)); } catch { return null; }
    });
  },

  async analyzeRecentEvolutions(patientName: string, evolutions: any[]) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Você é um Psiquiatra e Analista Clínico Sênior. Analise as últimas 5 sessões de ${patientName}.
        
        HISTÓRICO RECENTE:
        ${JSON.stringify(evolutions)}

        OBJETIVO:
        Identificar padrões imediatos de humor e gatilhos agudos.
        
        FOCO EM RISCOS (TRIAGEM ATIVA):
        - Ideação Suicida: Verifique termos de desesperança, despedida ou morte.
        - Recaída/Vícios: Observe menções a lapsos, fissura (craving) ou comportamentos impulsivos.
        - Psicose: Identifique desorganização, paranóia ou percepções sensoriais atípicas.

        ESTRUTURA DA RESPOSTA:
        # Panorama Recente
        [Resumo da evolução nas últimas 5 sessões]
        
        # Alertas de Segurança
        [Liste riscos identificados ou 'Nenhum risco agudo detectado']
        
        # Sugestão de Manejo
        [Conduta imediata para a próxima sessão]`,
        config: { thinkingConfig: { thinkingBudget: 15000 } }
      });
      return response.text;
    });
  },

  async analyzeEvolutionHistory(patientName: string, evolutions: any[]) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Realize uma análise clínica longitudinal exaustiva de ${patientName}.
        
        CONJUNTO DE DADOS (EVOLUÇÕES):
        ${JSON.stringify(evolutions)}

        DIRETRIZES DE ANÁLISE:
        1. EVOLUÇÃO CLÍNICA: Mapeie a trajetória do humor e funcionalidade desde o início.
        2. ANÁLISE DE RISCO CRÍTICO: Procure evidências latentes ou explícitas de:
           - Ideação Suicida ou Automutilação.
           - Recaída em Substâncias ou Adicções Comportamentais.
           - Surtos Psicóticos ou Descompensação Grave.
        3. SUGESTÕES TERAPÊUTICAS: Baseie-se em protocolos de TCC ou Psiquiatria de evidência para sugerir os próximos passos.

        FORMATO: Use Markdown estruturado para prontuário.`,
        config: { thinkingConfig: { thinkingBudget: 32768 } }
      });
      return response.text;
    });
  },

  async generateDischargeSummary(patient: any, evolutions: any[]) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Redija um RELATÓRIO DE ALTA para ${patient.name}.
        EVOLUÇÕES: ${JSON.stringify(evolutions)}
        ESTRUTURA: Motivo, Evolução, Estado Atual (incluindo ausência de riscos), e Recomendações Pós-Alta.`,
        config: { thinkingConfig: { thinkingBudget: 25000 } }
      });
      return response.text;
    });
  },

  async analyzeNeuroTestBattery(patientName: string, tests: any[]) {
    return withRetry(async () => {
      const ai = getAI();
      const testContext = tests.map(t => (
        `Teste: ${t.testName} | Z: ${t.zScore} | Classif: ${t.classification}`
      )).join('\n');

      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Redija um LAUDO NEUROPSICOLÓGICO CONSOLIDADO para ${patientName}.
        RESULTADOS:
        ${testContext}`,
        config: { thinkingConfig: { thinkingBudget: 32768 } }
      });
      return response.text;
    });
  },

  async chatWithGemini(message: string) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: message,
      });
      return response.text;
    });
  },

  async analyzeClinicalRisk(notes: string) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analise risco (low, medium, high) e humor (1-5) baseado nesta nota: "${notes}". Retorne APENAS JSON.`,
        config: { responseMimeType: "application/json" }
      });
      return JSON.parse(cleanJSON(response.text));
    });
  },

  async generateAppointmentSummary(notes: string) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Resuma tecnicamente para prontuário de forma concisa: "${notes}"`
      });
      return response.text;
    });
  },

  async analyzeCBTDistortions(thought: string) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analise distorções cognitivas: "${thought}". Retorne JSON com 'distortions', 'explanation' e 'adaptiveSocraticQuestion'.`,
        config: { responseMimeType: "application/json" }
      });
      return JSON.parse(cleanJSON(response.text));
    });
  },

  async medicalGrounding(query: string) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: query,
        config: { tools: [{ googleSearch: {} }] },
      });
      return { 
        text: response.text || '', 
        sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [] 
      };
    });
  },

  async generateWhatsAppTemplate(specialty: string, doctorName: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Crie um template amigável de WhatsApp para triagem em ${specialty} (Dr. ${doctorName}).`,
    });
    return response.text;
  },

  async diagnosticSynthesis(prompt: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: { thinkingConfig: { thinkingBudget: 15000 } }
    });
    return response.text;
  },

  async suggestPrescription(history: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Com base no histórico: ${history}, sugira medicação coerente (JSON).`,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(cleanJSON(response.text));
  },

  async suggestOptimalSlots(patientsContext: string, currentSchedule: string) {
    return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Sugira horários otimizados baseados no contexto: ${patientsContext} e agenda: ${currentSchedule}. Retorne JSON.`,
        config: { 
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 15000 }
        }
      });
      return JSON.parse(cleanJSON(response.text));
    });
  }
};
