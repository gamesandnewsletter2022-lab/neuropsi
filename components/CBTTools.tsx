
import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Brain, 
  Target, 
  AlertTriangle, 
  ArrowRight, 
  Sparkles, 
  Save, 
  History, 
  Activity,
  Lightbulb,
  CheckCircle2,
  CloudUpload,
  CloudCheck
} from 'lucide-react';
import { dataService } from '../services/dataService';
import { geminiService } from '../services/geminiService';
import { CBTEntry, Patient } from '../types';

const CBTTools: React.FC<{ patientId: string | null }> = ({ patientId }) => {
  const [entries, setEntries] = useState<CBTEntry[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<'rpd' | 'history'>('rpd');
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastAutoSave, setLastAutoSave] = useState<Date | null>(null);
  
  const [formData, setFormData] = useState({
    situation: '',
    automaticThought: '',
    emotion: '',
    intensity: 50,
    behavior: '',
    adaptiveResponse: ''
  });

  const formDataRef = useRef(formData);
  const isDirtyRef = useRef(false);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  const [aiAnalysis, setAiAnalysis] = useState<{
    distortions: string[],
    explanation: string,
    adaptiveSocraticQuestion: string
  } | null>(null);

  // Load patient data and drafts
  useEffect(() => {
    if (patientId) {
      setEntries(dataService.getCBTSessions(patientId));
      const p = dataService.getPatients().find(x => x.id === patientId);
      setPatient(p || null);

      // Load draft if exists
      const draft = dataService.getCBTDraft(patientId);
      if (draft) {
        setFormData(draft);
        isDirtyRef.current = false;
      } else {
        setFormData({ situation: '', automaticThought: '', emotion: '', intensity: 50, behavior: '', adaptiveResponse: '' });
        isDirtyRef.current = false;
      }
    }
  }, [patientId]);

  // Auto-save logic: Every 2 minutes
  useEffect(() => {
    if (!patientId || activeTab !== 'rpd') return;

    const autoSaveInterval = setInterval(() => {
      if (isDirtyRef.current && patientId) {
        setIsAutoSaving(true);
        dataService.saveCBTDraft(patientId, formDataRef.current);
        
        setTimeout(() => {
          setIsAutoSaving(false);
          setLastAutoSave(new Date());
          isDirtyRef.current = false;
        }, 800);
      }
    }, 120000); // 2 minutes

    return () => clearInterval(autoSaveInterval);
  }, [patientId, activeTab]);

  const handleFormChange = (updates: Partial<typeof formData>) => {
    setFormData(prev => {
      const next = { ...prev, ...updates };
      isDirtyRef.current = true;
      return next;
    });
  };

  const handleAnalyzeThought = async () => {
    if (!formData.automaticThought.trim()) return;
    setIsAnalyzing(true);
    try {
      const res = await geminiService.analyzeCBTDistortions(formData.automaticThought);
      setAiAnalysis(res);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveRPD = () => {
    if (!patientId || !formData.situation) return;
    
    const newEntry: CBTEntry = {
      id: Math.random().toString(36).substr(2, 9),
      patientId,
      date: new Date().toISOString(),
      situation: formData.situation,
      automaticThought: formData.automaticThought,
      emotion: formData.emotion,
      intensity: formData.intensity,
      behavior: formData.behavior,
      cognitiveDistortions: aiAnalysis?.distortions || [],
      adaptiveResponse: formData.adaptiveResponse
    };

    dataService.saveCBTEntry(newEntry);
    setEntries([newEntry, ...entries]);
    setFormData({ situation: '', automaticThought: '', emotion: '', intensity: 50, behavior: '', adaptiveResponse: '' });
    setAiAnalysis(null);
    isDirtyRef.current = false;
    setLastAutoSave(null);
    setActiveTab('history');
  };

  if (!patientId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-800 p-12 text-center">
        <Brain size={64} className="mb-6 opacity-20" />
        <h3 className="text-xl font-black uppercase tracking-tighter">Módulo TCC Indisponível</h3>
        <p className="max-w-xs mt-2 text-sm">Selecione um paciente para iniciar o Registro de Pensamentos Disfuncionais (RPD) e análise de crenças.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="bg-purple-600 p-3 rounded-2xl shadow-xl shadow-purple-200 dark:shadow-none">
            <MessageSquare className="text-white" size={24} />
          </div>
          <div>
            <div className="flex items-center space-x-3">
              <h2 className="text-2xl font-black uppercase tracking-tighter">Protocolo TCC</h2>
              {activeTab === 'rpd' && (
                <div className="flex items-center space-x-2">
                  {isAutoSaving ? (
                    <div className="flex items-center space-x-1.5 px-2 py-1 bg-blue-50 dark:bg-blue-900/20 rounded-lg animate-pulse">
                      <CloudUpload size={14} className="text-blue-500" />
                      <span className="text-[10px] font-black uppercase text-blue-500 tracking-tighter">Salvando...</span>
                    </div>
                  ) : lastAutoSave ? (
                    <div className="flex items-center space-x-1.5 px-2 py-1 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <CloudCheck size={14} className="text-green-500" />
                      <span className="text-[10px] font-black uppercase text-green-500 tracking-tighter">Rascunho: {lastAutoSave.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Registro de Pensamentos & Reestruturação</p>
          </div>
        </div>
        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
          <button 
            onClick={() => setActiveTab('rpd')}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'rpd' ? 'bg-white dark:bg-gray-700 shadow-sm text-purple-600' : 'text-gray-400'}`}
          >
            Novo RPD
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-white dark:bg-gray-700 shadow-sm text-purple-600' : 'text-gray-400'}`}
          >
            Histórico TCC
          </button>
        </div>
      </header>

      {activeTab === 'rpd' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border border-gray-200 dark:border-gray-800 shadow-sm space-y-6">
              <div className="space-y-4">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">1. Situação (Quem, Onde, Quando, O quê?)</label>
                <textarea 
                  value={formData.situation}
                  onChange={e => handleFormChange({ situation: e.target.value })}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-950 border-none rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 h-24 text-sm"
                  placeholder="Descreva o evento ativador..."
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest">2. Pensamento Automático</label>
                  <button 
                    onClick={handleAnalyzeThought}
                    disabled={isAnalyzing || !formData.automaticThought}
                    className="flex items-center space-x-2 text-[10px] font-black uppercase text-purple-600 hover:text-purple-700 disabled:opacity-30"
                  >
                    <Sparkles size={14} />
                    <span>Detectar Distorções IA</span>
                  </button>
                </div>
                <textarea 
                  value={formData.automaticThought}
                  onChange={e => handleFormChange({ automaticThought: e.target.value })}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-950 border-none rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 h-24 text-sm"
                  placeholder="O que passou pela sua cabeça naquele momento?"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest">3. Emoção</label>
                  <input 
                    value={formData.emotion}
                    onChange={e => handleFormChange({ emotion: e.target.value })}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-950 border-none rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    placeholder="Ex: Tristeza, Medo, Raiva"
                  />
                </div>
                <div className="space-y-4">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Intensidade ({formData.intensity}%)</label>
                  <input 
                    type="range"
                    min="0" max="100"
                    value={formData.intensity}
                    onChange={e => handleFormChange({ intensity: parseInt(e.target.value) })}
                    className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-purple-600"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">4. Resposta Adaptativa / Desafio</label>
                <textarea 
                  value={formData.adaptiveResponse}
                  onChange={e => handleFormChange({ adaptiveResponse: e.target.value })}
                  className="w-full p-4 bg-purple-50 dark:bg-purple-900/10 border-none rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 h-24 text-sm italic"
                  placeholder="Qual a evidência contra esse pensamento? Existe outra interpretação?"
                />
              </div>

              <button 
                onClick={handleSaveRPD}
                disabled={!formData.situation || !formData.automaticThought}
                className="w-full py-5 bg-purple-600 text-white rounded-[1.5rem] font-black text-lg shadow-xl shadow-purple-100 dark:shadow-none hover:bg-purple-700 transition-all flex items-center justify-center space-x-3 active:scale-95 disabled:opacity-50"
              >
                <Save size={24} />
                <span>Salvar Registro Clínico TCC</span>
              </button>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border border-purple-100 dark:border-purple-800/30 shadow-sm relative overflow-hidden">
              <Sparkles className="absolute -right-6 -top-6 text-purple-100 dark:text-purple-900/20" size={100} />
              <div className="relative z-10 space-y-6">
                <div className="flex items-center space-x-3">
                  <Brain className="text-purple-600" size={24} />
                  <h3 className="text-xs font-black uppercase tracking-widest text-purple-900 dark:text-purple-100">Análise Cognitiva IA</h3>
                </div>

                {isAnalyzing ? (
                  <div className="flex flex-col items-center py-10 space-y-4 animate-pulse">
                    <Activity className="text-purple-400" size={32} />
                    <span className="text-[10px] font-black uppercase text-purple-400">Mapeando Esquemas...</span>
                  </div>
                ) : aiAnalysis ? (
                  <div className="space-y-6 animate-in slide-in-from-bottom duration-500">
                    <div className="flex flex-wrap gap-2">
                      {aiAnalysis.distortions.map(d => (
                        <span key={d} className="px-3 py-1 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-[10px] font-black uppercase rounded-full border border-red-100 dark:border-red-900/50">
                          {d}
                        </span>
                      ))}
                    </div>
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/10 rounded-2xl border border-purple-100 dark:border-purple-800/20">
                      <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed font-medium">
                        {aiAnalysis.explanation}
                      </p>
                    </div>
                    {aiAnalysis.adaptiveSocraticQuestion && (
                      <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/20">
                        <div className="flex items-center space-x-2 mb-2">
                          <Lightbulb className="text-blue-500" size={14} />
                          <span className="text-[10px] font-black uppercase text-blue-500">Pergunta Socrática Sugerida</span>
                        </div>
                        <p className="text-xs text-gray-700 dark:text-gray-300 font-bold italic">
                          "{aiAnalysis.adaptiveSocraticQuestion}"
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-10 text-center opacity-30">
                    <AlertTriangle className="mx-auto mb-3" size={32} />
                    <p className="text-[10px] font-black uppercase tracking-widest">Insira um pensamento para análise</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm">
               <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-6 flex items-center space-x-2">
                 <History size={16} />
                 <span>Tendências de Crenças</span>
               </h3>
               <div className="space-y-4">
                 <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-black uppercase text-gray-500">Catastrofização</span>
                      <span className="text-xs font-black text-purple-600">Alta</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-purple-600 h-full w-[80%]" />
                    </div>
                 </div>
                 <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-black uppercase text-gray-500">Auto-Monitoramento</span>
                      <span className="text-xs font-black text-green-600">Melhorando</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-green-500 h-full w-[45%]" />
                    </div>
                 </div>
               </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in slide-in-from-right duration-500">
          {entries.length === 0 ? (
            <div className="py-20 text-center bg-white dark:bg-gray-900 rounded-[2.5rem] border border-dashed border-gray-200 dark:border-gray-800">
               <History size={48} className="mx-auto text-gray-200 mb-4" />
               <p className="text-gray-400 font-bold uppercase text-xs tracking-widest">Nenhum registro de TCC encontrado.</p>
            </div>
          ) : (
            entries.map(entry => (
              <div key={entry.id} className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-all group">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{new Date(entry.date).toLocaleDateString()}</span>
                    <h4 className="text-sm font-black uppercase tracking-tight text-gray-800 dark:text-gray-200 mt-1">{entry.emotion} ({entry.intensity}%)</h4>
                  </div>
                  <div className="flex gap-1.5">
                    {entry.cognitiveDistortions.map(d => (
                      <span key={d} className="px-2 py-0.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-[8px] font-black uppercase rounded border border-red-100 dark:border-red-900/50">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <p className="text-[9px] font-black text-purple-600 uppercase tracking-widest">Situação & Pensamento</p>
                    <p className="text-xs font-bold text-gray-500 italic">"{entry.situation}"</p>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{entry.automaticThought}</p>
                  </div>
                  {entry.adaptiveResponse && (
                    <div className="space-y-2 p-4 bg-green-50 dark:bg-green-900/10 rounded-2xl border border-green-100 dark:border-green-800/20">
                      <div className="flex items-center space-x-2">
                        <CheckCircle2 className="text-green-500" size={14} />
                        <p className="text-[9px] font-black text-green-600 uppercase tracking-widest">Resposta Adaptativa</p>
                      </div>
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 leading-relaxed">{entry.adaptiveResponse}</p>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default CBTTools;
