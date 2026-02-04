
import React, { useState, useEffect } from 'react';
import { 
  Activity, Brain, Clipboard, MessageSquareHeart, ChevronLeft, Sparkles, 
  Info, Layout, Pill, Download, Plus, FileText, CheckCircle2, 
  TrendingUp, AlertCircle, RefreshCw, BarChart, LogOut, Search, ShieldAlert
} from 'lucide-react';
import { dataService } from '../services/dataService';
import { pdfService } from '../services/pdfService';
import { geminiService } from '../services/geminiService';
import { Patient, Prescription, Evolution } from '../types';
import PatientEHR from './PatientEHR';
import CBTTools from './CBTTools';
import NeuroTests from './NeuroTests';
import PrescriptionModule from './PrescriptionModule';

interface PatientProfileProps {
  patientId: string | null;
  onBack: () => void;
}

const PatientProfile: React.FC<PatientProfileProps> = ({ patientId, onBack }) => {
  const [activeSubTab, setActiveSubTab] = useState('overview');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [evolutions, setEvolutions] = useState<Evolution[]>([]);
  const [latestEvolution, setLatestEvolution] = useState<Evolution | null>(null);
  const [showNewPrescription, setShowNewPrescription] = useState(false);
  
  // AI States
  const [clinicalInsight, setClinicalInsight] = useState<string | null>(null);
  const [isAnalyzingHistory, setIsAnalyzingHistory] = useState(false);
  const [isAnalyzingRecent, setIsAnalyzingRecent] = useState(false);
  const [isGeneratingDischarge, setIsGeneratingDischarge] = useState(false);

  useEffect(() => {
    if (patientId) {
      const p = dataService.getPatients().find(x => x.id === patientId);
      if (p) {
        setPatient(p);
        setPrescriptions(dataService.getPrescriptions(patientId));
        const evos = dataService.getEvolutions(patientId);
        setEvolutions(evos);
        if (evos.length > 0) setLatestEvolution(evos[0]);
      }
    }
  }, [patientId, showNewPrescription, activeSubTab]);

  const handleDeepAnalysis = async () => {
    if (!patient || evolutions.length === 0) return;
    setIsAnalyzingHistory(true);
    setClinicalInsight(null);
    try {
      const insight = await geminiService.analyzeEvolutionHistory(patient.name, evolutions);
      setClinicalInsight(insight || "Análise indisponível.");
    } catch (e) {
      alert("Erro ao processar análise longitudinal. Verifique a cota da API.");
    } finally {
      setIsAnalyzingHistory(false);
    }
  };

  const handleRecentAnalysis = async () => {
    if (!patient || evolutions.length === 0) return;
    setIsAnalyzingRecent(true);
    setClinicalInsight(null);
    try {
      const recentEvos = evolutions.slice(0, 5);
      const insight = await geminiService.analyzeRecentEvolutions(patient.name, recentEvos);
      setClinicalInsight(insight || "Análise recente indisponível.");
    } catch (e) {
      alert("Erro ao processar análise das últimas 5 evoluções.");
    } finally {
      setIsAnalyzingRecent(false);
    }
  };

  const handleGenerateDischargeReport = async () => {
    if (!patient || evolutions.length === 0) {
      alert("Dados insuficientes para gerar relatório de alta.");
      return;
    }
    setIsGeneratingDischarge(true);
    try {
      const synthesis = await geminiService.generateDischargeSummary(patient, evolutions);
      if (synthesis) {
        pdfService.generateDischargeReport(patient, synthesis);
      }
    } catch (e) {
      alert("Erro ao gerar relatório de alta via IA.");
    } finally {
      setIsGeneratingDischarge(false);
    }
  };

  if (!patient) return null;

  const SubTabBtn = ({ id, label, icon: Icon }: any) => (
    <button
      onClick={() => setActiveSubTab(id)}
      className={`flex items-center space-x-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
        activeSubTab === id ? 'bg-blue-600 text-white shadow-xl scale-105' : 'bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-50 border shadow-sm'
      }`}
    >
      <Icon size={14} />
      <span>{label}</span>
    </button>
  );

  const containsHighRisk = clinicalInsight?.toLowerCase().includes('ideação') || 
                          clinicalInsight?.toLowerCase().includes('recaída') || 
                          clinicalInsight?.toLowerCase().includes('psicose') ||
                          clinicalInsight?.toLowerCase().includes('risco alto');

  return (
    <div className="h-full flex flex-col space-y-6 animate-in fade-in">
      {showNewPrescription && <PrescriptionModule patient={patient} onClose={() => setShowNewPrescription(false)} user={{ name: 'Dr. Neuro', crm: 'CRM-SP 123456' }} />}

      <header className="flex flex-col md:flex-row justify-between gap-6">
        <div className="flex items-center space-x-6">
          <button onClick={onBack} className="p-3 bg-white border rounded-2xl hover:bg-gray-50 transition-all shadow-sm"><ChevronLeft size={20} /></button>
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-3xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-xl">{patient.name.charAt(0)}</div>
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tighter">{patient.name}</h2>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{patient.cpf} • {patient.status === 'active' ? 'Ativo' : 'Alta'}</div>
            </div>
          </div>
        </div>
        <div className="flex space-x-2 overflow-x-auto pb-2 no-scrollbar">
          <SubTabBtn id="overview" label="Panorama" icon={Layout} />
          <SubTabBtn id="ehr" label="Clínica" icon={Clipboard} />
          <SubTabBtn id="prescriptions" label="Receitas" icon={Pill} />
          <SubTabBtn id="cbt" label="TCC" icon={MessageSquareHeart} />
          <SubTabBtn id="tests" label="NeuroTests" icon={Brain} />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {activeSubTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10">
            <div className="lg:col-span-8 space-y-8">
              <div className="bg-white dark:bg-gray-900 p-10 rounded-[3rem] border shadow-sm relative overflow-hidden">
                <Sparkles className="absolute -right-6 -top-6 text-blue-50 dark:text-blue-900/10 opacity-40" size={180} />
                <h3 className="text-[10px] font-black uppercase text-gray-400 mb-8 flex items-center gap-2 tracking-widest">
                  <Info size={16} className="text-blue-500"/> Resumo Executivo
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 relative z-10">
                   <div className="space-y-4">
                     <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Último Registro Clínico</p>
                     <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-3xl border italic shadow-inner">
                       <p className="text-sm font-medium text-gray-700 dark:text-gray-300 leading-relaxed">
                         {latestEvolution ? latestEvolution.content.substring(0, 180) + '...' : "Nenhuma evolução registrada."}
                       </p>
                     </div>
                   </div>
                   <div className="grid grid-cols-1 gap-6">
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Consentimento (TCLE)</p>
                        <div className="flex items-center gap-2">
                           <CheckCircle2 size={16} className={patient.tcleStatus?.startsWith('signed') ? 'text-green-500' : 'text-gray-300'} />
                           <p className="text-xs font-black uppercase text-gray-600 dark:text-gray-400">{patient.tcleStatus?.replace('signed_', 'Validado: ') || 'Pendente'}</p>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Alerta de Risco</p>
                        <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase inline-block ${latestEvolution?.risk === 'high' ? 'bg-red-50 text-red-600' : latestEvolution?.risk === 'medium' ? 'bg-yellow-50 text-yellow-600' : 'bg-green-50 text-green-600'}`}>
                          {latestEvolution?.risk || 'low'}
                        </span>
                      </div>
                   </div>
                </div>
              </div>

              {/* IA DEEP ANALYSIS - CLINICAL HISTORY */}
              <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/10 dark:to-blue-900/10 p-10 rounded-[3rem] border border-blue-100 dark:border-blue-800 relative shadow-sm">
                <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-600 rounded-2xl text-white shadow-lg"><Brain size={24}/></div>
                    <div>
                      <h3 className="text-xl font-black uppercase tracking-tighter text-blue-900 dark:text-blue-100">NeuroIA: Análise Longitudinal</h3>
                      <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Escaneamento de Riscos e Sugestões Terapêuticas</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <button 
                      onClick={handleRecentAnalysis} 
                      disabled={isAnalyzingRecent || evolutions.length === 0}
                      className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-gray-800 text-purple-600 rounded-xl text-[10px] font-black uppercase shadow hover:bg-purple-50 transition-all disabled:opacity-50 active:scale-95"
                    >
                      {isAnalyzingRecent ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14}/>}
                      Panorama Recente (Últ. 5)
                    </button>
                    <button 
                      onClick={handleDeepAnalysis} 
                      disabled={isAnalyzingHistory || evolutions.length === 0}
                      className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-gray-800 text-blue-600 rounded-xl text-[10px] font-black uppercase shadow hover:bg-blue-50 transition-all disabled:opacity-50 active:scale-95"
                    >
                      {isAnalyzingHistory ? <RefreshCw size={14} className="animate-spin" /> : <TrendingUp size={14}/>}
                      Análise Histórica Completa
                    </button>
                    <button 
                      onClick={handleGenerateDischargeReport}
                      disabled={isGeneratingDischarge || evolutions.length === 0}
                      className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow hover:bg-blue-700 transition-all disabled:opacity-50 active:scale-95"
                    >
                      {isGeneratingDischarge ? <RefreshCw size={14} className="animate-spin" /> : <LogOut size={14}/>}
                      Gerar Alta
                    </button>
                  </div>
                </div>

                {isAnalyzingHistory || isGeneratingDischarge || isAnalyzingRecent ? (
                  <div className="flex flex-col items-center py-20 space-y-4 animate-pulse">
                    <RefreshCw className="animate-spin text-blue-600" size={48} />
                    <p className="text-[10px] font-black uppercase text-blue-600 tracking-[0.2em]">IA NeuroPsiq em Raciocínio Profundo...</p>
                  </div>
                ) : clinicalInsight ? (
                  <div className="space-y-6 animate-in slide-in-from-top duration-700">
                     {containsHighRisk && (
                       <div className="p-4 bg-red-600 text-white rounded-2xl flex items-center gap-4 animate-bounce">
                          <ShieldAlert size={24}/>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest">Alerta de Segurança Crítico</p>
                            <p className="text-xs font-bold">IA detectou padrões compatíveis com risco de vida ou descompensação grave.</p>
                          </div>
                       </div>
                     )}
                     <div className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl p-8 rounded-[2.5rem] border shadow-inner prose dark:prose-invert max-w-none">
                        <div className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-medium leading-relaxed text-sm">
                          {clinicalInsight}
                        </div>
                     </div>
                     <div className="flex items-center gap-2 text-[9px] font-black uppercase text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-4 py-2 rounded-lg w-fit border border-amber-100">
                       <AlertCircle size={14}/>
                       Parecer Técnico: Esta análise é gerada por IA e deve ser validada integralmente pelo profissional.
                     </div>
                  </div>
                ) : (
                  <div className="py-20 text-center opacity-30 flex flex-col items-center bg-white/50 rounded-[2.5rem] border border-dashed">
                    <Activity size={48} className="mb-4 text-blue-600" />
                    <p className="text-xs font-black uppercase tracking-[0.3em]">
                      {evolutions.length > 0 ? 'Solicite uma análise para identificar correlações clínicas.' : 'Dados insuficientes para análise de IA.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-6">
               <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm">
                  <h4 className="text-[10px] font-black uppercase text-gray-400 mb-6 flex items-center gap-2">
                    <BarChart size={14}/> Métricas de Acompanhamento
                  </h4>
                  <div className="space-y-4">
                     <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                       <span className="text-[9px] font-black uppercase text-gray-500">Total de Evoluções</span>
                       <span className="text-sm font-black text-blue-600">{evolutions.length}</span>
                     </div>
                     <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                       <span className="text-[9px] font-black uppercase text-gray-500">Média de Humor</span>
                       <span className="text-sm font-black text-blue-600">
                         {evolutions.length ? (evolutions.reduce((a, b) => a + b.mood, 0) / evolutions.length).toFixed(1) : '-'}
                       </span>
                     </div>
                  </div>
               </div>

               <div className="bg-blue-600 p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
                  <Plus className="absolute -right-4 -top-4 opacity-10" size={100} />
                  <h4 className="text-[10px] font-black uppercase tracking-widest mb-4">Ações Rápidas</h4>
                  <div className="grid grid-cols-1 gap-3">
                     <button className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/10 hover:bg-white/20 transition-all text-left">
                        <span className="text-[10px] font-black uppercase">Solicitar Assinatura Gov.br</span>
                        <FileText size={16}/>
                     </button>
                     <button onClick={() => setActiveSubTab('ehr')} className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/10 hover:bg-white/20 transition-all text-left">
                        <span className="text-[10px] font-black uppercase">Novo Registro Clínico</span>
                        <Plus size={16}/>
                     </button>
                  </div>
               </div>
            </div>
          </div>
        )}
        
        {activeSubTab === 'ehr' && <PatientEHR patientId={patientId} />}
        {activeSubTab === 'cbt' && <CBTTools patientId={patientId} />}
        {activeSubTab === 'tests' && <NeuroTests patientId={patientId} />}
        
        {activeSubTab === 'prescriptions' && (
          <div className="space-y-6">
             <div className="flex justify-between items-center px-2">
                <h3 className="text-xl font-black uppercase tracking-tighter">Receituário Digital</h3>
                <button onClick={() => setShowNewPrescription(true)} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase flex items-center gap-2 shadow-xl shadow-blue-100 transition-transform hover:scale-105"><Plus size={16} /> Prescrever</button>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-10">
               {prescriptions.length === 0 ? (
                 <div className="col-span-full py-24 text-center bg-white dark:bg-gray-900 rounded-[3rem] border border-dashed opacity-40">
                    <Pill size={48} className="mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-400 font-bold uppercase text-[10px] tracking-widest">Nenhuma receita prescrita.</p>
                 </div>
               ) : prescriptions.map(p => (
                 <div key={p.id} className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm flex flex-col justify-between hover:shadow-md transition-all border-gray-100 dark:border-gray-800">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{new Date(p.date).toLocaleDateString()}</span>
                        <h4 className="text-sm font-black text-blue-600 uppercase mt-1">VIDAAS {p.vidaasAuthId}</h4>
                      </div>
                      <button onClick={() => pdfService.generatePrescription(patient, p)} className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Download size={20} /></button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {p.medications.map((m, i) => (
                        <div key={i} className="text-[10px] font-bold text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 border px-3 py-1.5 rounded-xl border-gray-100 dark:border-gray-700">{m.name} {m.dosage}</div>
                      ))}
                    </div>
                 </div>
               ))}
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientProfile;
