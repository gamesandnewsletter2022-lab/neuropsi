
import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Sparkles,
  Clipboard,
  FileText,
  ShieldAlert,
  Smile,
  RefreshCw,
  Zap,
  Save,
  Edit3,
  Lock,
  Tag,
  Hash,
  AlertCircle
} from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { dataService } from '../services/dataService';
import { Evolution, Patient, Anamnese } from '../types';

const PatientEHR: React.FC<{ patientId: string | null }> = ({ patientId }) => {
  const [activeTab, setActiveTab] = useState('evolutions');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [isEditingAnamnese, setIsEditingAnamnese] = useState(false);
  const [newEvolutionText, setNewEvolutionText] = useState('');
  const [historySummary, setHistorySummary] = useState<string | null>(null);
  const [evolutions, setEvolutions] = useState<Evolution[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [evolutionTags, setEvolutionTags] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState('');
  
  const [anamneseForm, setAnamneseForm] = useState<Anamnese>({
    mainComplaint: '',
    medications: '',
    education: '',
    laterality: 'Destro',
    clinicalHistory: ''
  });

  useEffect(() => {
    if (patientId) {
      const p = dataService.getPatients().find(x => x.id === patientId);
      if (p) {
        setPatient(p);
        setEvolutions(dataService.getEvolutions(patientId));
        if (p.anamnese) setAnamneseForm(p.anamnese);
        else setAnamneseForm({
          mainComplaint: p.history || '',
          medications: '',
          education: '',
          laterality: 'Destro',
          clinicalHistory: ''
        });
      }
    }
  }, [patientId]);

  const handleSaveEvolution = async () => {
    if (!newEvolutionText.trim() || !patientId) return;
    setIsProcessing(true);
    try {
      const assessment = await geminiService.analyzeClinicalRisk(newEvolutionText);
      // Fixed: Added mandatory 'type' and 'title' properties inherited from ClinicalEvent
      const evo: Evolution = {
        id: Math.random().toString(36).substr(2, 9),
        patientId,
        date: new Date().toISOString(),
        type: 'evolution',
        title: 'Evolução Clínica',
        content: newEvolutionText,
        mood: assessment.mood || 3,
        risk: assessment.risk || 'low',
        tags: evolutionTags,
        isLocked: false
      };
      dataService.saveEvolution(evo);
      setEvolutions([evo, ...evolutions]);
      setNewEvolutionText('');
      setEvolutionTags([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAnamnese = () => {
    if (!patient) return;
    const updatedPatient = { ...patient, anamnese: anamneseForm };
    dataService.savePatient(updatedPatient);
    setPatient(updatedPatient);
    setIsEditingAnamnese(false);
  };

  const handleSummarizeHistory = async () => {
    if (!patient) return;
    setIsGeneratingSummary(true);
    try {
      const content = `Anamnese: ${JSON.stringify(anamneseForm)}. Evoluções recentes: ${evolutions.slice(0,3).map(e => e.content).join('; ')}`;
      const summary = await geminiService.generateAppointmentSummary(content);
      setHistorySummary(summary || "Resumo indisponível no momento.");
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  if (!patientId || !patient) return null;

  return (
    <div className="flex flex-col h-full space-y-6 overflow-hidden">
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex space-x-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl shadow-inner">
          <button onClick={() => setActiveTab('evolutions')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all flex items-center gap-2 ${activeTab === 'evolutions' ? 'bg-white dark:bg-gray-700 text-blue-600 shadow-md' : 'text-gray-400'}`}><FileText size={14}/> Evoluções</button>
          <button onClick={() => setActiveTab('data')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all flex items-center gap-2 ${activeTab === 'data' ? 'bg-white dark:bg-gray-700 text-blue-600 shadow-md' : 'text-gray-400'}`}><Clipboard size={14}/> Anamnese</button>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
           <ShieldAlert size={16} className="text-blue-500" />
           <span>Auditoria Habilitada: Prontuário bloqueia em 24h</span>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-0">
        <div className="lg:col-span-8 overflow-y-auto custom-scrollbar pr-2 pb-10">
          {activeTab === 'evolutions' ? (
            <div className="space-y-8 animate-in slide-in-from-left duration-500">
              <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border shadow-sm relative">
                <textarea 
                  value={newEvolutionText}
                  onChange={(e) => setNewEvolutionText(e.target.value)}
                  placeholder="Inicie o registro clínico da sessão... A IA analisará riscos e humor automaticamente."
                  className="w-full h-40 p-6 bg-gray-50 dark:bg-gray-950 rounded-[2rem] outline-none resize-none mb-6 font-medium text-sm border-none focus:ring-2 focus:ring-blue-100 shadow-inner"
                />
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <div className="flex flex-wrap gap-2">
                    {evolutionTags.map(tag => (
                      <span key={tag} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 text-[10px] font-black uppercase rounded-lg border border-blue-100">
                        <Hash size={12}/> {tag}
                        <button onClick={() => setEvolutionTags(evolutionTags.filter(t => t !== tag))} className="hover:text-red-500"><RefreshCw size={12} className="rotate-45"/></button>
                      </span>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Tag"
                      value={currentTag}
                      onChange={e => setCurrentTag(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { setEvolutionTags([...evolutionTags, currentTag]); setCurrentTag(''); } }}
                      className="px-3 py-1.5 bg-transparent border border-dashed rounded-lg text-[10px] font-black uppercase outline-none w-20"
                    />
                  </div>
                  <button onClick={handleSaveEvolution} disabled={isProcessing || !newEvolutionText.trim()} className="px-10 py-4 bg-blue-600 text-white rounded-[1.5rem] font-black text-xs uppercase shadow-xl hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center gap-2">
                    {isProcessing ? <RefreshCw className="animate-spin" size={16} /> : <Save size={16} />}
                    Confirmar Evolução
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {evolutions.length === 0 ? (
                  <div className="py-20 text-center text-gray-400 font-bold uppercase text-xs opacity-30">Nenhum registro clínico encontrado.</div>
                ) : evolutions.map(evo => (
                  <div key={evo.id} className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                    <div className={`absolute left-0 top-0 bottom-0 w-2 ${evo.risk === 'high' ? 'bg-red-500' : evo.risk === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                    <div className="flex justify-between items-start mb-6">
                      <div className="space-y-1">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{new Date(evo.date).toLocaleString()}</span>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {evo.tags?.map(t => <span key={t} className="text-[8px] font-black text-blue-500 uppercase">#{t}</span>)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                         <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 px-4 py-2 rounded-2xl border shadow-inner">
                           <Smile size={16} className="text-blue-500" />
                           <div className="flex space-x-1">
                             {[1,2,3,4,5].map(i => <div key={i} className={`w-1.5 h-1.5 rounded-full ${i <= evo.mood ? 'bg-blue-500' : 'bg-gray-200'}`} />)}
                           </div>
                         </div>
                         <Lock size={16} className="text-gray-300" />
                      </div>
                    </div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{evo.content}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 p-10 rounded-[3rem] border shadow-xl space-y-10 animate-in zoom-in duration-500">
               <div className="flex items-center justify-between border-b pb-8">
                 <div className="flex items-center gap-4">
                   <div className="p-3 bg-blue-100 rounded-2xl text-blue-600"><Clipboard size={24} /></div>
                   <h3 className="text-2xl font-black uppercase tracking-tighter">Anamnese Detalhada</h3>
                 </div>
                 <div className="flex gap-3">
                    <button onClick={handleSummarizeHistory} disabled={isGeneratingSummary} className="px-5 py-2.5 bg-purple-50 text-purple-600 rounded-2xl text-[10px] font-black uppercase flex items-center gap-2 hover:bg-purple-100 transition-all shadow-sm">
                      {isGeneratingSummary ? <RefreshCw className="animate-spin" size={14}/> : <Zap size={14}/>} Síntese IA
                    </button>
                    <button onClick={() => isEditingAnamnese ? handleSaveAnamnese() : setIsEditingAnamnese(true)} className="px-5 py-2.5 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center gap-2 hover:bg-blue-700 transition-all shadow-xl">
                      {isEditingAnamnese ? <Save size={14}/> : <Edit3 size={14}/>} {isEditingAnamnese ? 'Finalizar' : 'Editar'}
                    </button>
                 </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <AnamneseField label="Queixa Principal" value={anamneseForm.mainComplaint} edit={isEditingAnamnese} onChange={v => setAnamneseForm({...anamneseForm, mainComplaint: v})} />
                  <AnamneseField label="Medicações de Uso Contínuo" value={anamneseForm.medications} edit={isEditingAnamnese} onChange={v => setAnamneseForm({...anamneseForm, medications: v})} />
                  <AnamneseField label="Nível de Escolaridade" value={anamneseForm.education} edit={isEditingAnamnese} onChange={v => setAnamneseForm({...anamneseForm, education: v})} />
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Lateralidade</label>
                    {isEditingAnamnese ? (
                      <select value={anamneseForm.laterality} onChange={e => setAnamneseForm({...anamneseForm, laterality: e.target.value as any})} className="w-full bg-gray-50 p-4 rounded-2xl font-bold text-sm outline-none shadow-inner border-none focus:ring-2 focus:ring-blue-100">
                        <option value="Destro">Destro</option><option value="Canhoto">Canhoto</option><option value="Ambidestro">Ambidestro</option>
                      </select>
                    ) : ( <p className="text-sm font-black text-gray-800">{anamneseForm.laterality}</p> )}
                  </div>
               </div>

               <div className="space-y-4 pt-10 border-t border-gray-100">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Histórico Clínico Expandido</label>
                  {isEditingAnamnese ? (
                    <textarea value={anamneseForm.clinicalHistory} onChange={e => setAnamneseForm({...anamneseForm, clinicalHistory: e.target.value})} className="w-full bg-gray-50 p-6 rounded-[2rem] h-48 font-medium text-sm outline-none shadow-inner border-none focus:ring-2 focus:ring-blue-100" />
                  ) : ( <p className="text-sm text-gray-600 leading-relaxed italic border-l-4 border-blue-50 pl-6">{anamneseForm.clinicalHistory || "Registro de histórico longo não preenchido."}</p> )}
               </div>

               {historySummary && (
                 <div className="p-10 bg-purple-50/50 rounded-[2.5rem] border border-purple-100 animate-in slide-in-from-top duration-700">
                    <div className="flex items-center gap-3 mb-6 text-purple-900">
                       <div className="bg-purple-600 p-2 rounded-xl text-white shadow-lg"><Sparkles size={18}/></div>
                       <span className="text-xs font-black uppercase tracking-[0.2em]">Síntese Diagnóstica IA</span>
                    </div>
                    <p className="text-sm text-gray-700 italic border-l-4 border-purple-200 pl-6 leading-relaxed">{historySummary}</p>
                 </div>
               )}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-blue-600 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden flex flex-col items-center text-center">
            <Sparkles className="absolute -right-10 -top-10 text-blue-500 opacity-20" size={180} />
            <div className="relative z-10">
              <div className="bg-white/10 p-4 rounded-3xl mb-6 inline-block"><AlertCircle size={32}/></div>
              <h3 className="text-xs font-black uppercase tracking-widest mb-4">Avisos de Prontuário</h3>
              <p className="text-xs font-medium leading-relaxed opacity-80 italic">
                Atenção: Paciente apresenta oscilações de adesão medicamentosa. Recomenda-se reforço em psicoeducação na próxima sessão.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 p-8 rounded-[3rem] border shadow-sm">
             <h3 className="text-[10px] font-black uppercase text-gray-400 mb-6 flex items-center gap-2"><Tag size={16}/> Tags Recorrentes</h3>
             <div className="flex flex-wrap gap-2">
                {['Ansiedade', 'Foco', 'Depressão', 'Família', 'Trabalho'].map(t => (
                  <span key={t} className="px-3 py-1.5 bg-gray-50 rounded-xl text-[9px] font-black uppercase text-gray-500 border border-gray-100">{t}</span>
                ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AnamneseField = ({ label, value, edit, onChange }: any) => (
  <div className="space-y-3">
    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">{label}</label>
    {edit ? (
      <input value={value} onChange={e => onChange(e.target.value)} className="w-full bg-gray-50 p-4 rounded-2xl font-bold text-sm outline-none shadow-inner border-none focus:ring-2 focus:ring-blue-100" />
    ) : (
      <p className="text-sm font-black text-gray-800 dark:text-gray-100">{value || "Dado não coletado"}</p>
    )}
  </div>
);

export default PatientEHR;
