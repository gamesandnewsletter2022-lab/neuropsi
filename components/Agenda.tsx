
import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Clock, 
  X, 
  Calendar as CalendarIcon, 
  Sparkles, 
  RefreshCw, 
  FileText,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Activity
} from 'lucide-react';
import { dataService } from '../services/dataService';
import { geminiService } from '../services/geminiService';
import { Appointment, Patient, Evolution } from '../types';

const Agenda: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ patientId: '', time: '09:00', type: 'consulta' as const });
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isSummarizing, setIsSummarizing] = useState<string | null>(null);

  useEffect(() => {
    setAppointments(dataService.getAppointments());
    setPatients(dataService.getPatients());
  }, []);

  const handleSaveAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedPatient = patients.find(p => p.id === formData.patientId);
    if (!selectedPatient) return;

    const [hours, minutes] = formData.time.split(':');
    const appointmentDate = new Date(currentDate);
    appointmentDate.setHours(parseInt(hours), parseInt(minutes), 0);

    const newApp: Appointment = {
      id: Math.random().toString(36).substr(2, 9),
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      date: appointmentDate.toISOString(),
      type: formData.type,
      status: 'scheduled'
    };

    dataService.saveAppointment(newApp);
    setAppointments([...appointments, newApp]);
    setIsModalOpen(false);
  };

  const handleSuggestSlots = async () => {
    setIsSuggesting(true);
    try {
      const allEvolutions = dataService.getEvolutions('all');
      
      // Criar um snapshot clínico detalhado para a IA
      const patientsContext = patients.map(p => {
        const patientEvos = allEvolutions
          .filter(e => e.patientId === p.id)
          .slice(0, 3) // Últimas 3 evoluções
          .map(e => `[${new Date(e.date).toLocaleDateString()}] Humor: ${e.mood}/5, Risco: ${e.risk}`);
        
        return `Paciente: ${p.name}. Histórico Recente: ${patientEvos.join(' | ') || 'Sem registros'}. Status: ${p.status}.`;
      }).join('\n');
      
      const scheduleData = appointments
        .filter(a => new Date(a.date) >= new Date()) // Apenas compromissos futuros
        .map(a => `${a.patientName} em ${new Date(a.date).toLocaleString()} (${a.type})`)
        .join(', ');
      
      const res = await geminiService.suggestOptimalSlots(patientsContext, scheduleData);
      setSuggestions(res.suggestions || []);
    } catch (e) {
      console.error(e);
      alert("Erro ao gerar sugestões. Verifique a cota da API.");
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleGenerateSummary = async (app: Appointment) => {
    setIsSummarizing(app.id);
    try {
      const evos = dataService.getEvolutions(app.patientId);
      const lastEvo = evos[0];
      if (lastEvo) {
        const summary = await geminiService.generateAppointmentSummary(lastEvo.content);
        const updatedApp = { ...app, summary: summary || 'Resumo indisponível' };
        dataService.updateAppointment(updatedApp);
        setAppointments(appointments.map(a => a.id === app.id ? updatedApp : a));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSummarizing(null);
    }
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const padding = Array.from({ length: firstDay }, (_, i) => null);

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center space-x-4">
          <h2 className="text-2xl font-black uppercase tracking-tighter">Agenda Estratégica</h2>
          <button 
            onClick={handleSuggestSlots}
            disabled={isSuggesting}
            className="flex items-center space-x-2 px-6 py-3 bg-purple-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-purple-100 dark:shadow-none transition-all active:scale-95 disabled:opacity-50"
          >
            {isSuggesting ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>Otimizar Agenda via IA</span>
          </button>
        </div>
        <div className="flex space-x-2">
          <div className="flex items-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-2 shadow-sm">
            <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft size={20} /></button>
            <span className="px-4 font-black min-w-[150px] text-center capitalize text-sm">
              {currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </span>
            <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronRight size={20} /></button>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl font-black flex items-center space-x-2 shadow-xl shadow-blue-100 dark:shadow-none transition-all active:scale-95"
          >
            <Plus size={18} />
            <span className="text-xs uppercase tracking-widest">Novo Agendamento</span>
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-6">
          {suggestions.length > 0 && (
            <div className="bg-white dark:bg-gray-900 border-2 border-purple-500 p-8 rounded-[2.5rem] shadow-2xl animate-in slide-in-from-top duration-700 relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4">
                  <button onClick={() => setSuggestions([])} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"><X size={16} className="text-gray-400"/></button>
               </div>
               <div className="flex items-center gap-4 mb-8">
                 <div className="bg-purple-600 p-3 rounded-2xl text-white shadow-lg"><Activity size={24}/></div>
                 <div>
                   <h3 className="text-xl font-black uppercase tracking-tighter">Sugestões de Otimização Clínica</h3>
                   <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest">Baseado em Risco e Evolução Recente (Gemini 3 Pro)</p>
                 </div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {suggestions.map((s, idx) => (
                    <div key={idx} className={`p-6 rounded-3xl border-2 transition-all hover:scale-105 ${s.priority === 'high' ? 'bg-red-50 dark:bg-red-900/10 border-red-200' : s.priority === 'medium' ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200' : 'bg-gray-50 dark:bg-gray-800 border-gray-100'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase ${s.priority === 'high' ? 'bg-red-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}>
                          Prioridade: {s.priority}
                        </span>
                        <TrendingUp size={14} className={s.priority === 'high' ? 'text-red-500' : 'text-gray-400'} />
                      </div>
                      <p className="text-sm font-black mb-1">{s.patientName}</p>
                      <p className="text-xs font-bold text-blue-600 mb-4">{s.suggestedTime}</p>
                      <div className="p-3 bg-white/50 dark:bg-black/20 rounded-xl border border-dashed border-gray-200 dark:border-gray-800">
                        <p className="text-[10px] font-medium leading-relaxed italic text-gray-600 dark:text-gray-400">"{s.reasoning}"</p>
                      </div>
                    </div>
                  ))}
               </div>
            </div>
          )}

          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-800 shadow-sm p-8 h-[calc(100%-80px)] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-7 mb-6">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                <div key={d} className="text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px bg-gray-100 dark:bg-gray-800 rounded-[1.5rem] overflow-hidden border border-gray-100 dark:border-gray-800">
              {padding.concat(days).map((day, idx) => (
                <div key={idx} className="bg-white dark:bg-gray-900 min-h-[140px] p-3 relative group hover:bg-blue-50/30 transition-colors">
                  {day && (
                    <>
                      <span className={`text-xs font-black ${day === new Date().getDate() && currentDate.getMonth() === new Date().getMonth() ? 'text-white bg-blue-600 px-2 py-1 rounded-lg' : 'text-gray-400'}`}>
                        {day}
                      </span>
                      <div className="mt-3 space-y-1.5">
                        {appointments
                          .filter(a => {
                            const d = new Date(a.date);
                            return d.getDate() === day && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
                          })
                          .map(a => (
                            <div key={a.id} className="text-[9px] p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-200 rounded-xl border border-blue-100 dark:border-blue-800 truncate font-bold">
                              {new Date(a.date).getHours().toString().padStart(2, '0')}:00 - {a.patientName}
                            </div>
                          ))
                        }
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-800 shadow-sm p-8 space-y-6 h-full flex flex-col">
          <h3 className="font-black uppercase tracking-widest text-[10px] text-gray-400 flex items-center space-x-2">
            <Clock size={16} className="text-blue-500" />
            <span>Próximos Compromissos</span>
          </h3>
          <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
            {appointments.length === 0 ? (
              <div className="text-center py-20 opacity-30">
                <CalendarIcon size={32} className="mx-auto mb-2" />
                <p className="text-[10px] font-black uppercase">Nenhum agendamento futuro.</p>
              </div>
            ) : (
              appointments
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                .map(a => (
                <div key={a.id} className="group relative p-5 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] border border-transparent hover:border-blue-100 transition-all">
                  <div className="flex justify-between items-start mb-2">
                    <p className="text-blue-600 font-black text-xs uppercase tracking-wider">{new Date(a.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
                    <span className="text-[8px] font-black uppercase px-2 py-0.5 bg-white dark:bg-gray-700 rounded-full border border-gray-100 dark:border-gray-600">{a.type}</span>
                  </div>
                  <p className="font-black text-sm text-gray-900 dark:text-gray-100 mb-2">{a.patientName}</p>
                  
                  {a.summary ? (
                    <div className="mt-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-100 dark:border-purple-800/40">
                      <p className="text-[9px] font-bold text-purple-700 dark:text-purple-300 italic">"{a.summary}"</p>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleGenerateSummary(a)}
                      disabled={isSummarizing === a.id}
                      className="mt-3 flex items-center space-x-2 text-[9px] font-black uppercase text-blue-600 hover:text-blue-700 disabled:opacity-50"
                    >
                      {isSummarizing === a.id ? <RefreshCw size={12} className="animate-spin" /> : <FileText size={12} />}
                      <span>Auto-Resumo IA</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center space-x-3">
                <div className="bg-blue-600 p-2 rounded-xl text-white"><CalendarIcon size={20} /></div>
                <h3 className="text-xl font-black uppercase tracking-tighter">Agendar Sessão</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X /></button>
            </div>
            <form onSubmit={handleSaveAppointment} className="space-y-6">
               <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Paciente</label>
                 <select 
                   required
                   value={formData.patientId}
                   onChange={e => setFormData({...formData, patientId: e.target.value})}
                   className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                 >
                   <option value="">Selecione um paciente...</option>
                   {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                 </select>
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Horário</label>
                   <input 
                     type="time" 
                     value={formData.time}
                     onChange={e => setFormData({...formData, time: e.target.value})}
                     className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-blue-500"
                   />
                 </div>
                 <div className="space-y-2">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tipo</label>
                   <select 
                     value={formData.type}
                     onChange={e => setFormData({...formData, type: e.target.value as any})}
                     className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-blue-500"
                   >
                     <option value="consulta">Consulta</option>
                     <option value="teste">Teste</option>
                     <option value="retorno">Retorno</option>
                   </select>
                 </div>
               </div>
               <button type="submit" className="w-full py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-blue-100 dark:shadow-none hover:bg-blue-700 transition-all active:scale-95">
                 Confirmar Agendamento
               </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Agenda;
