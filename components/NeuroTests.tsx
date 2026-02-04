
import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Calculator, Brain, Target, Activity, CheckCircle2, 
  History, Sparkles, TrendingUp, Info, ArrowUpRight, ArrowDownRight, Minus, 
  AlertCircle, BarChart3, Radar, Zap, FileBadge, FileText, ChevronRight,
  TrendingDown, Download, Printer, Table, List, RefreshCw, MessageSquare
} from 'lucide-react';
import { 
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, 
  Radar as RadarArea, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Cell, LineChart, Line
} from 'recharts';
import { dataService } from '../services/dataService';
import { geminiService } from '../services/geminiService';
import { pdfService } from '../services/pdfService';
import { scoringService, NORMATIVE_DATA } from '../services/normativeTables';
import { NeuroTest, Patient, UserRole } from '../types';

const TEST_LIBRARY = [
  { id: 'WAIS-IV', name: 'WAIS-IV - Inteligência Adultos', category: 'Inteligência', type: 'bateria' },
  { id: 'Stroop', name: 'Stroop Test - Cores e Palavras', category: 'Atenção/FE', type: 'neuro' },
  { id: 'RAVLT', name: 'RAVLT - Memória Auditiva', category: 'Memória', type: 'neuro' },
  { id: 'TMT', name: 'TMT - Trail Making Test (A & B)', category: 'Atenção/FE', type: 'neuro' },
  { id: 'BDI-II', name: 'BDI-II - Escala de Depressão', category: 'Emocional', type: 'escala' }
];

interface NeuroTestsProps {
  patientId: string | null;
  user?: { name: string; role: UserRole } | null;
}

const NeuroTests: React.FC<NeuroTestsProps> = ({ patientId, user }) => {
  const [patientTests, setPatientTests] = useState<NeuroTest[]>([]);
  const [selectedTestId, setSelectedTestId] = useState('WAIS-IV');
  const [subscores, setSubscores] = useState<Record<string, string>>({});
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [activeView, setActiveView] = useState<'calc' | 'history' | 'report' | 'normative'>('calc');
  const [isGeneratingInsight, setIsGeneratingInsight] = useState<string | null>(null);

  useEffect(() => {
    if (patientId) {
      setPatientTests(dataService.getTests(patientId));
      const p = dataService.getPatients().find(x => x.id === patientId);
      setPatient(p || null);
    }
  }, [patientId]);

  const generateAutoInsight = async (test: NeuroTest) => {
    setIsGeneratingInsight(test.id);
    try {
      const prompt = `Interprete tecnicamente este teste: ${test.testName}.
      Paciente: ${patient?.name}.
      Resultados: Z-Score ${test.zScore}, Percentil ${test.percentile}%, Classificação: ${test.classification}.
      Subscores: ${JSON.stringify(test.subscores)}.
      Forneça um parágrafo técnico sobre o que isso significa para o funcionamento cognitivo, correlacionando se possível com critérios do DSM-5 ou CID-11.`;
      
      const insight = await geminiService.chatWithGemini(prompt);
      const updatedTest = { ...test, aiInsights: insight };
      dataService.saveTest(updatedTest);
      setPatientTests(prev => prev.map(t => t.id === test.id ? updatedTest : t));
    } catch (e) { console.error("Erro no insight:", e); }
    finally { setIsGeneratingInsight(null); }
  };

  const handleCalculate = async () => {
    const testDef = NORMATIVE_DATA[selectedTestId];
    if (!testDef) return;

    let result: Partial<NeuroTest> = {
      id: Math.random().toString(36).substr(2, 9),
      patientId: patientId!,
      testId: selectedTestId,
      testName: TEST_LIBRARY.find(t => t.id === selectedTestId)?.name || selectedTestId,
      date: new Date().toISOString(),
      subscores: {},
    };

    if (selectedTestId === 'WAIS-IV') {
      const scaledScores: Record<string, number> = {};
      const indexSums: Record<string, number> = { ICV: 0, IRP: 0, IMO: 0, IVP: 0 };
      const indexCounts: Record<string, number> = { ICV: 0, IRP: 0, IMO: 0, IVP: 0 };
      Object.keys(testDef.subtests).forEach(subName => {
        const rawVal = subscores[subName];
        const subNorm = testDef.subtests[subName];
        if (subNorm && rawVal) {
          const scaled = scoringService.rawToScaled(parseInt(rawVal) || 0, subNorm.m, subNorm.s);
          scaledScores[subName] = scaled;
          indexSums[subNorm.cat] += scaled;
          indexCounts[subNorm.cat]++;
        }
      });
      const indices: Record<string, number> = {};
      let totalScaledSum = 0;
      Object.entries(indexSums).forEach(([idx, sum]) => {
        if (indexCounts[idx] > 0) {
          const score = scoringService.sumToIndex(sum, indexCounts[idx]);
          indices[idx] = score;
          totalScaledSum += sum;
        }
      });
      const fsiq = scoringService.sumToIndex(totalScaledSum, 10);
      const z = (fsiq - 100) / 15;
      result.rawScore = fsiq;
      result.zScore = parseFloat(z.toFixed(2));
      result.percentile = scoringService.calculatePercentile(z);
      result.classification = scoringService.getClassification(fsiq, 'iq');
      result.subscores = { ...scaledScores, ...indices };
      result.interpretation = `QI Total: ${fsiq} (${result.classification}). Perfil fático sugere funcionamento cognitivo ${result.classification.toLowerCase()}.`;
    } else {
      const firstSubKey = Object.keys(testDef.subtests)[0];
      const rawVal = parseInt(subscores[firstSubKey] || '0');
      const norm = testDef.subtests[firstSubKey];
      const z = scoringService.calculateZ(rawVal, norm.m, norm.s, norm.inverse);
      result.rawScore = rawVal;
      result.zScore = z;
      result.percentile = scoringService.calculatePercentile(z);
      result.classification = scoringService.getClassification(z, 'z', selectedTestId);
      result.interpretation = `Resultado no teste ${selectedTestId}: ${result.classification}.`;
      result.subscores = { [firstSubKey]: rawVal };
    }

    const finalTest = result as NeuroTest;
    dataService.saveTest(finalTest);
    setPatientTests(prev => [finalTest, ...prev]);
    setSubscores({});
    setActiveView('history');
    generateAutoInsight(finalTest);
  };

  const latestWais = patientTests.find(t => t.testId === 'WAIS-IV');
  const radarData = latestWais ? [
    { subject: 'ICV', A: latestWais.subscores?.ICV || 100 },
    { subject: 'IRP', A: latestWais.subscores?.IRP || 100 },
    { subject: 'IMO', A: latestWais.subscores?.IMO || 100 },
    { subject: 'IVP', A: latestWais.subscores?.IVP || 100 },
  ] : [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 h-full overflow-hidden flex flex-col">
      <header className="bg-white dark:bg-gray-900 p-6 rounded-3xl border shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center space-x-4">
          <div className="bg-blue-600 p-3 rounded-2xl shadow-lg"><Brain className="text-white" size={24} /></div>
          <div>
            <h2 className="text-xl font-black uppercase tracking-tighter">NeuroMetric Precision</h2>
            <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1">
              <Zap size={10}/> Sistema de Correlação Clínica IA
            </p>
          </div>
        </div>
        <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-2xl border shadow-inner overflow-x-auto no-scrollbar">
          <NavBtn active={activeView === 'calc'} onClick={() => setActiveView('calc')} icon={Calculator} label="Cálculo" />
          <NavBtn active={activeView === 'history'} onClick={() => setActiveView('history')} icon={History} label="Histórico" />
          <NavBtn active={activeView === 'report'} onClick={() => setActiveView('report')} icon={Sparkles} label="Correlação IA" />
          <NavBtn active={activeView === 'normative'} onClick={() => setActiveView('normative')} icon={Table} label="Normas" />
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        <div className="lg:col-span-8 overflow-y-auto custom-scrollbar pr-1">
          {activeView === 'calc' && (
            <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-xl space-y-8 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3"><ClipboardList className="text-blue-600" size={24} /><h3 className="text-lg font-black uppercase tracking-tighter">Novo Protocolo</h3></div>
                <select value={selectedTestId} onChange={(e) => { setSelectedTestId(e.target.value); setSubscores({}); }} className="bg-gray-50 dark:bg-gray-800 border rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none">
                  {TEST_LIBRARY.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.keys(NORMATIVE_DATA[selectedTestId]?.subtests || {}).map(sub => (
                  <div key={sub} className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                    <div className="flex flex-col"><span className="text-xs font-bold">{sub}</span><span className="text-[8px] font-black text-blue-500 uppercase">{NORMATIVE_DATA[selectedTestId].subtests[sub].cat}</span></div>
                    <input type="number" value={subscores[sub] || ''} onChange={(e) => setSubscores({...subscores, [sub]: e.target.value})} className="w-24 bg-white dark:bg-gray-700 border rounded-xl p-3 text-center text-sm font-bold shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Bruto" />
                  </div>
                ))}
              </div>
              <button onClick={handleCalculate} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl hover:bg-blue-700 transition-all flex items-center justify-center gap-3">
                <CheckCircle2 size={20} /><span>Arquivar e Interpretar</span>
              </button>
            </div>
          )}

          {activeView === 'history' && (
            <div className="space-y-4 animate-in slide-in-from-left">
              {patientTests.length === 0 ? (
                <div className="bg-white p-20 text-center text-gray-400 font-bold uppercase text-[10px] rounded-[2rem]">Nenhum teste registrado.</div>
              ) : patientTests.map(t => (
                <div key={t.id} className="bg-white dark:bg-gray-900 p-6 rounded-3xl border shadow-sm flex flex-col md:flex-row justify-between items-center gap-4 group relative overflow-hidden">
                  {isGeneratingInsight === t.id && (
                    <div className="absolute inset-0 bg-blue-600/10 backdrop-blur-[2px] flex items-center justify-center gap-2 z-10 animate-pulse">
                      <RefreshCw size={16} className="animate-spin text-blue-600" /><span className="text-[10px] font-black uppercase text-blue-600">Interpretação IA em progresso...</span>
                    </div>
                  )}
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900 rounded-2xl flex items-center justify-center text-blue-600 font-black">{t.testId.charAt(0)}</div>
                    <div>
                      <div className="flex items-center gap-2"><p className="font-black text-sm uppercase">{t.testId}</p>{t.aiInsights && <Sparkles size={14} className="text-purple-500" />}</div>
                      <p className="text-[9px] text-gray-400 font-bold">{new Date(t.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="text-center"><p className="text-[8px] font-black text-gray-400 uppercase mb-1">Percentil</p><p className="text-lg font-black">{t.percentile}%</p></div>
                    <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800 border rounded-xl"><span className="text-[9px] font-black uppercase text-gray-500">{t.classification}</span></div>
                    <div className="flex gap-2">
                      <button onClick={() => patient && pdfService.generateTestReport(patient, t, user?.name)} className="p-3 bg-white border rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Download size={18} /></button>
                      <button onClick={() => generateAutoInsight(t)} className="p-3 bg-purple-50 text-purple-600 border border-purple-100 rounded-xl hover:bg-purple-600 hover:text-white transition-all"><Zap size={18} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeView === 'report' && (
            <div className="space-y-6 animate-in zoom-in">
              <div className="bg-gradient-to-br from-blue-700 to-indigo-900 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                <Sparkles className="absolute -right-6 -top-6 opacity-10" size={160} />
                <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                  <div className="p-4 bg-white/10 rounded-3xl backdrop-blur-md"><Activity size={40}/></div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black uppercase tracking-tighter">Correlação Clínica de Bateria</h3>
                    <p className="text-xs font-medium text-blue-100 max-w-md italic">O Gemini 3 Pro analisará as discrepâncias estatísticas entre todos os testes aplicados para formular hipóteses diagnósticas.</p>
                  </div>
                  <button 
                    onClick={async () => {
                      if (!patient || patientTests.length === 0) return;
                      setIsAiProcessing(true);
                      const synthesis = await geminiService.analyzeNeuroTestBattery(patient.name, patientTests);
                      setAiAnalysis(synthesis || 'Falha na análise.');
                      setIsAiProcessing(false);
                    }}
                    disabled={isAiProcessing || patientTests.length === 0}
                    className="px-10 py-4 bg-white text-blue-600 rounded-2xl font-black text-xs uppercase shadow-xl hover:scale-105 transition-all flex items-center gap-3 disabled:opacity-50"
                  >
                    {isAiProcessing ? <RefreshCw className="animate-spin" size={16} /> : <TrendingUp size={16} />}
                    Gerar Parecer de Correlação
                  </button>
                </div>
              </div>

              {aiAnalysis && (
                <div className="bg-white dark:bg-gray-900 p-10 rounded-[3rem] border shadow-xl space-y-8 animate-in slide-in-from-bottom">
                  <div className="flex items-center gap-4 text-purple-600 border-b pb-6">
                    <div className="p-2 bg-purple-100 rounded-xl"><MessageSquare size={20} /></div>
                    <h4 className="font-black text-sm uppercase tracking-widest">Síntese de Diagnóstico Diferencial IA</h4>
                  </div>
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <div className="text-sm font-medium leading-relaxed text-gray-700 dark:text-gray-300 whitespace-pre-wrap italic pl-6 border-l-4 border-purple-200 dark:border-purple-800">
                      {aiAnalysis}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeView === 'normative' && (
            <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-xl space-y-6 animate-in zoom-in">
              <h3 className="text-lg font-black uppercase tracking-tighter flex items-center gap-2"><Table className="text-blue-500"/> Tabelas Normativas</h3>
              <div className="grid grid-cols-1 gap-6">
                 {Object.entries(NORMATIVE_DATA).map(([test, def]: [string, any]) => (
                   <div key={test} className="border rounded-2xl overflow-hidden">
                      <div className="bg-gray-100 dark:bg-gray-800 px-6 py-4 flex justify-between items-center"><span className="font-black text-xs uppercase">{test}</span><span className="text-[9px] font-bold text-gray-500 uppercase">{def.metric}</span></div>
                      <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                         {def.subtests && Object.entries(def.subtests).map(([sub, val]: [string, any]) => (
                           <div key={sub} className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-xl"><p className="text-[8px] font-black text-gray-400 uppercase truncate">{sub}</p><p className="text-xs font-bold text-blue-600">M: {val.m} | DP: {val.s}</p></div>
                         ))}
                      </div>
                   </div>
                 ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6 flex flex-col min-h-0">
          <div className="bg-gray-900 dark:bg-black p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden flex-shrink-0">
            <Radar className="absolute -right-10 -bottom-10 opacity-5" size={180} />
            <div className="relative z-10">
              <h4 className="font-black text-[10px] uppercase mb-8 flex items-center gap-2 text-blue-400 tracking-widest"><Target size={14} /><span>Perfil Fatorial Ativo</span></h4>
              <div className="h-[220px]">
                {latestWais ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="rgba(255,255,255,0.1)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 9, fontWeight: 'bold' }} />
                      <RadarArea name="Paciente" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} strokeWidth={3} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center opacity-20 text-center px-6"><Radar size={40} className="mb-2" /><p className="text-[9px] font-black uppercase">Dados insuficientes para radar.</p></div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-xl flex-1 flex flex-col overflow-hidden">
             <div className="flex items-center justify-between mb-6 border-b pb-4">
                <div className="flex items-center gap-3"><div className="bg-purple-100 p-2 rounded-xl text-purple-600"><Sparkles size={18}/></div><h3 className="text-xs font-black uppercase tracking-widest text-gray-500">Último Insight IA</h3></div>
                <button onClick={async () => patientTests[0] && generateAutoInsight(patientTests[0])} disabled={isAiProcessing || patientTests.length === 0} className="p-2 hover:bg-purple-50 rounded-xl transition-all"><RefreshCw size={18} className={isGeneratingInsight ? 'animate-spin text-purple-600' : 'text-gray-400'} /></button>
             </div>
             <div className="flex-1 overflow-y-auto custom-scrollbar">
                {patientTests[0]?.aiInsights ? (
                  <div className="p-6 bg-purple-50 dark:bg-purple-900/10 rounded-2xl text-xs font-medium text-gray-700 dark:text-gray-300 italic leading-relaxed border border-purple-100 dark:border-purple-800/30">{patientTests[0].aiInsights}</div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-10 opacity-30"><AlertCircle size={32} className="mb-4" /><p className="text-[9px] font-black uppercase tracking-widest leading-relaxed">Nenhum insight disponível.</p></div>
                )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const NavBtn = ({ active, onClick, icon: Icon, label }: any) => (
  <button onClick={onClick} className={`flex items-center space-x-2 px-5 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${active ? 'bg-white dark:bg-gray-700 shadow-md text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>
    <Icon size={14} /><span>{label}</span>
  </button>
);

export default NeuroTests;
