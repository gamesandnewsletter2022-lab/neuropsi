
import React, { useState, useEffect } from 'react';
import { 
  BrainCircuit, Search, Sparkles, FileText, Info, ExternalLink, 
  Users, Activity, Target, AlertTriangle, ChevronRight, BarChart3, 
  FileSearch, ClipboardCheck, Microscope, RefreshCw, Copy, Check,
  Download
} from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { dataService } from '../services/dataService';
import { pdfService } from '../services/pdfService';
import { Patient, NeuroTest } from '../types';

const NeuroIA: React.FC = () => {
  const [query, setQuery] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [result, setResult] = useState<{ text: string; sources?: any[] } | null>(null);
  const [mode, setMode] = useState<'synthesis' | 'grounding' | 'battery'>('synthesis');
  const [copied, setCopied] = useState(false);
  
  // States para o modo Battery
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientTests, setPatientTests] = useState<NeuroTest[]>([]);

  useEffect(() => {
    if (mode === 'battery') {
      setPatients(dataService.getPatients());
    }
  }, [mode]);

  useEffect(() => {
    if (selectedPatientId) {
      setPatientTests(dataService.getTests(selectedPatientId));
    } else {
      setPatientTests([]);
    }
  }, [selectedPatientId]);

  const handleProcess = async () => {
    setIsThinking(true);
    setResult(null);
    setCopied(false);
    try {
      if (mode === 'synthesis') {
        const text = await geminiService.diagnosticSynthesis(query);
        setResult({ text: text || '' });
      } else if (mode === 'grounding') {
        const res = await geminiService.medicalGrounding(query);
        setResult(res);
      } else if (mode === 'battery') {
        const patient = patients.find(p => p.id === selectedPatientId);
        if (patient && patientTests.length > 0) {
          const res = await geminiService.analyzeNeuroTestBattery(patient.name, patientTests);
          setResult({ text: res || '' });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsThinking(false);
    }
  };

  const copyToClipboard = () => {
    if (result) {
      navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportPDF = () => {
    const patient = patients.find(p => p.id === selectedPatientId);
    if (patient && result) {
      pdfService.generateFullNeuroReport(patient, result.text);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-8 pb-24">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-4 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-3xl mb-4 shadow-xl shadow-blue-100 dark:shadow-none">
          <BrainCircuit className="text-white" size={40} />
        </div>
        <h2 className="text-4xl font-black uppercase tracking-tighter">NeuroIA Hub</h2>
        <p className="text-gray-500 max-w-xl mx-auto font-medium">
          Raciocínio Clínico de Alta Precisão • Correlação Multi-Domínio • Evidências Baseadas em Escores
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-[3rem] p-10 border shadow-2xl space-y-8 relative overflow-hidden">
        <div className="flex flex-wrap gap-2 p-1.5 bg-gray-50 dark:bg-gray-800 rounded-2xl w-fit">
          <ModeBtn active={mode === 'synthesis'} onClick={() => setMode('synthesis')} icon={Sparkles} label="Síntese" />
          <ModeBtn active={mode === 'battery'} onClick={() => setMode('battery')} icon={BarChart3} label="Correlação de Bateria" />
          <ModeBtn active={mode === 'grounding'} onClick={() => setMode('grounding')} icon={Search} label="Grounding Médico" />
        </div>

        {mode === 'battery' && (
          <div className="space-y-6 animate-in slide-in-from-top duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Paciente Alvo</label>
                <select 
                  value={selectedPatientId}
                  onChange={e => setSelectedPatientId(e.target.value)}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"
                >
                  <option value="">Selecione para analisar bateria...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-2xl border border-blue-100 dark:border-blue-800 flex items-center gap-4">
                 <div className="p-3 bg-white dark:bg-gray-800 rounded-xl text-blue-600 shadow-sm"><FileSearch size={20}/></div>
                 <div>
                   <p className="text-[10px] font-black uppercase text-blue-600">Testes Localizados</p>
                   <p className="text-lg font-black">{patientTests.length} protocolos</p>
                 </div>
              </div>
            </div>

            {patientTests.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {patientTests.map(t => (
                  <div key={t.id} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                    <p className="text-[8px] font-black text-gray-400 uppercase truncate">{t.testId}</p>
                    <p className="text-[10px] font-bold truncate">{t.classification}</p>
                  </div>
                ))}
              </div>
            ) : selectedPatientId ? (
              <div className="p-10 text-center bg-gray-50 dark:bg-gray-800 rounded-[2rem] border-2 border-dashed border-gray-200">
                <AlertTriangle className="mx-auto text-amber-500 mb-2" size={24}/>
                <p className="text-[10px] font-black uppercase text-gray-500 tracking-widest">Nenhum teste neuropsicológico registrado para este paciente.</p>
              </div>
            ) : null}
          </div>
        )}

        {mode !== 'battery' && (
          <div className="relative animate-in fade-in duration-500">
            <textarea 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={mode === 'synthesis' ? "Descreva o caso clínico, sintomas e observações para uma síntese profunda..." : "Ex: Quais os protocolos mais recentes para TDAH em adultos?"}
              className="w-full h-48 p-8 bg-gray-50 dark:bg-gray-950 border-none rounded-[2rem] focus:ring-2 focus:ring-blue-500 outline-none resize-none transition-all shadow-inner text-sm font-medium leading-relaxed"
            />
          </div>
        )}

        <div className="flex justify-center">
          <button 
            onClick={handleProcess}
            disabled={isThinking || (mode === 'battery' && patientTests.length === 0) || (mode !== 'battery' && !query.trim())}
            className="px-12 py-5 bg-blue-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] flex items-center gap-4 hover:bg-blue-700 disabled:opacity-50 shadow-2xl hover:scale-105 transition-all active:scale-95"
          >
            {isThinking ? (
              <RefreshCw className="animate-spin" size={20} />
            ) : (
              <Microscope size={20} />
            )}
            <span>{isThinking ? 'IA Analisando Multi-Domínios...' : mode === 'battery' ? 'Processar Correlação Clínica' : 'Iniciar Síntese Inteligente'}</span>
          </button>
        </div>

        {isThinking && (
          <div className="flex items-center gap-4 p-6 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-[2rem] border border-blue-100 dark:border-blue-800/50 animate-pulse">
            <Info size={24} />
            <div className="flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest mb-1">Pensamento Lateral Ativo (Gemini 3 Pro)</p>
              <p className="text-xs font-medium">O modelo está processando discrepâncias estatísticas e cruzando escores com critérios DSM-V-TR e CID-11...</p>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-8 pt-10 border-t border-gray-100 dark:border-gray-800 animate-in slide-in-from-bottom duration-700">
             <div className="bg-gray-50 dark:bg-gray-950 p-10 rounded-[3rem] shadow-inner border-none prose dark:prose-invert max-w-none relative">
               <div className="absolute top-8 right-8 flex gap-2">
                  <button 
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-xl text-[9px] font-black uppercase text-gray-500 hover:text-blue-600 shadow-sm transition-all"
                  >
                    {copied ? <Check size={14} className="text-green-500"/> : <Copy size={14}/>}
                    {copied ? 'Copiado' : 'Copiar Laudo'}
                  </button>
                  {mode === 'battery' && (
                    <button 
                      onClick={handleExportPDF}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase shadow-sm hover:bg-blue-700 transition-all"
                    >
                      <Download size={14}/>
                      PDF
                    </button>
                  )}
               </div>
               <div className="absolute top-8 left-8 flex items-center gap-2 text-[9px] font-black uppercase text-blue-500 tracking-widest opacity-50">
                 <ClipboardCheck size={14}/> Parecer Técnico NeuroIA
               </div>
               <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed font-medium pt-12 text-sm italic border-l-4 border-blue-200 dark:border-blue-800 pl-8">
                  {result.text}
               </div>
             </div>

             {result.sources && result.sources.length > 0 && (
               <div className="space-y-4">
                 <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                   <Target size={14}/> Grounding Científico (Citações Externas)
                 </h4>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {result.sources.map((source: any, idx: number) => (
                     <a 
                       key={idx}
                       href={source.web?.uri || '#'}
                       target="_blank"
                       rel="noopener noreferrer"
                       className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border hover:border-blue-400 transition-all group shadow-sm"
                     >
                       <span className="text-[11px] font-bold truncate pr-4 text-gray-600 dark:text-gray-400">{source.web?.title || 'Protocolo Clínico Reference'}</span>
                       <ExternalLink size={14} className="text-gray-400 group-hover:text-blue-500 shrink-0" />
                     </a>
                   ))}
                 </div>
               </div>
             )}
          </div>
        )}
      </div>
      
      {/* Rodapé Informativo */}
      <div className="flex items-center justify-center gap-3 opacity-30 group hover:opacity-100 transition-opacity">
        <AlertTriangle size={14}/>
        <span className="text-[9px] font-black uppercase tracking-[0.3em]">IA para suporte à decisão clínica • Validação técnica obrigatória</span>
      </div>
    </div>
  );
};

const ModeBtn = ({ active, onClick, icon: Icon, label }: any) => (
  <button 
    onClick={onClick}
    className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center space-x-2 transition-all ${
      active ? 'bg-white dark:bg-gray-700 shadow-md text-blue-600' : 'text-gray-400 hover:text-gray-600'
    }`}
  >
    <Icon size={14} />
    <span>{label}</span>
  </button>
);

export default NeuroIA;
