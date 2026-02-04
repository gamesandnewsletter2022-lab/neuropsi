
import React, { useState, useEffect } from 'react';
import { 
  X, Database, RefreshCw, Sparkles, FileUp, UserPlus, 
  MoreHorizontal, Search, Info, AlertTriangle, Clock,
  User, Calendar, Fingerprint, Phone, Mail, MapPin, Clipboard, Save
} from 'lucide-react';
import { Patient, Evolution } from '../types';
import { dataService } from '../services/dataService';
import { geminiService } from '../services/geminiService';

const PatientList: React.FC<{ onSelectPatient: (id: string) => void; searchTerm?: string }> = ({ onSelectPatient, searchTerm = '' }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isNewPatientModalOpen, setIsNewPatientModalOpen] = useState(false);
  const [importData, setImportData] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importStats, setImportStats] = useState({ current: 0, total: 0, currentName: '', timeLeft: 0 });
  
  // Novo Paciente Form State
  const [newPatient, setNewPatient] = useState({
    name: '',
    cpf: '',
    birthDate: '',
    phone: '',
    email: '',
    address: '',
    history: ''
  });

  useEffect(() => { 
    setPatients(dataService.getPatients()); 
  }, [isImporting, isNewPatientModalOpen]);

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || (p.cpf && p.cpf.includes(searchTerm))
  );

  const handleCreatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatient.name || !newPatient.cpf) {
      alert("Nome e CPF são obrigatórios.");
      return;
    }

    const patientRecord: Patient = {
      id: Math.random().toString(36).substr(2, 9),
      ...newPatient,
      status: 'active',
      createdAt: new Date().toISOString(),
      triageStatus: 'pending',
      tcleStatus: 'unsigned',
      anamnese: {
        mainComplaint: newPatient.history,
        medications: '',
        education: '',
        laterality: 'Destro',
        clinicalHistory: ''
      }
    };

    dataService.savePatient(patientRecord);
    setPatients(prev => [patientRecord, ...prev]);
    setIsNewPatientModalOpen(false);
    setNewPatient({ name: '', cpf: '', birthDate: '', phone: '', email: '', address: '', history: '' });
  };

  const handleBulkImport = async () => {
    if (!importData.trim()) return;
    setIsImporting(true);
    
    let segments: string[] = importData
      .split(/(?=PRONTUÁRIO|NOME:|PACIENTE:|CASO:)/i)
      .map(s => s.trim())
      .filter(s => s.length > 50);

    setImportStats({ current: 0, total: segments.length, currentName: '', timeLeft: 0 });

    for (let i = 0; i < segments.length; i++) {
      const block = segments[i];
      setImportStats(prev => ({ ...prev, currentName: "Analisando prontuário " + (i+1) }));

      try {
        const result = await geminiService.parseSingleMedicalRecord(block);
        if (result && result.patient?.name) {
          const patientId = Math.random().toString(36).substr(2, 9);
          const newPatientData: Patient = {
            ...result.patient,
            id: patientId,
            status: 'active',
            createdAt: new Date().toISOString(),
            triageStatus: 'completed',
            tcleStatus: 'unsigned',
            address: '',
            history: result.patient.history || ''
          };
          
          dataService.savePatient(newPatientData);
          
          if (result.evolutions && Array.isArray(result.evolutions)) {
            result.evolutions.forEach((evo: any) => {
              dataService.saveEvolution({
                ...evo,
                id: Math.random().toString(36).substr(2, 9),
                patientId: patientId,
                type: 'evolution',
                title: 'Importado via IA',
                isLocked: true
              } as any);
            });
          }
          setImportStats(prev => ({ ...prev, currentName: result.patient.name }));
        }
      } catch (e: any) {
        console.error("Erro no processamento do bloco", i, e);
      }
      
      setImportStats(prev => ({ ...prev, current: i + 1 }));
      
      if (i < segments.length - 1) {
        let waitTime = 35;
        while(waitTime > 0) {
          setImportStats(prev => ({ ...prev, timeLeft: waitTime }));
          await new Promise(r => setTimeout(r, 1000));
          waitTime--;
        }
        setImportStats(prev => ({ ...prev, timeLeft: 0 }));
      }
    }
    
    setIsImporting(false);
    setIsImportModalOpen(false);
    setImportData('');
    alert("Migração concluída com sucesso.");
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tighter">Gestão de Casos</h2>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest italic">Integração de Legados & Migração IA</p>
        </div>
        <div className="flex space-x-2">
           <button 
             onClick={() => setIsImportModalOpen(true)} 
             className="flex items-center space-x-2 px-4 py-2 bg-white dark:bg-gray-800 text-blue-600 border rounded-xl text-[10px] font-black uppercase shadow-sm hover:shadow-md transition-all active:scale-95"
           >
             <FileUp size={16} /><span>Migração em Lote</span>
           </button>
           <button 
             onClick={() => setIsNewPatientModalOpen(true)}
             className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow-xl hover:scale-105 transition-all active:scale-95"
           >
             <UserPlus size={16} /><span>Novo Cadastro</span>
           </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800/50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
              <th className="px-8 py-5">Paciente</th>
              <th className="px-8 py-5 text-center">TCLE</th>
              <th className="px-8 py-5">Status</th>
              <th className="px-8 py-5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {filteredPatients.length === 0 ? (
              <tr><td colSpan={4} className="px-8 py-20 text-center text-gray-400 font-bold uppercase text-xs opacity-40">Nenhum registro encontrado.</td></tr>
            ) : filteredPatients.map((p) => (
              <tr key={p.id} className="hover:bg-blue-50/30 dark:hover:bg-blue-900/10 cursor-pointer group" onClick={() => onSelectPatient(p.id)}>
                <td className="px-8 py-5">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 font-black">{p.name.charAt(0)}</div>
                    <div><span className="font-bold text-sm block">{p.name}</span><span className="text-[10px] text-gray-400 font-bold uppercase">{p.cpf || 'Doc Pendente'}</span></div>
                  </div>
                </td>
                <td className="px-8 py-5 text-center">
                  <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase border ${p.tcleStatus?.startsWith('signed') ? 'bg-green-50 text-green-600 border-green-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                    {p.tcleStatus?.replace('signed_', '') || 'Pendente'}
                  </span>
                </td>
                <td className="px-8 py-5">
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${p.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {p.status === 'active' ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
                <td className="px-8 py-5 text-right"><button className="p-2 hover:bg-gray-100 rounded-xl"><MoreHorizontal size={20} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL NOVO CADASTRO */}
      {isNewPatientModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in border border-gray-100 dark:border-gray-800">
            <header className="p-8 border-b dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/30">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 rounded-2xl text-white shadow-xl shadow-blue-100 dark:shadow-none"><UserPlus size={24}/></div>
                <div>
                  <h2 className="text-xl font-black uppercase tracking-tighter">Novo Registro Clínico</h2>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cadastro Individual de Paciente</p>
                </div>
              </div>
              <button onClick={() => setIsNewPatientModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={24} /></button>
            </header>

            <form onSubmit={handleCreatePatient} className="p-8 flex-1 overflow-y-auto custom-scrollbar space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 flex items-center gap-2"><User size={12}/> Nome Completo</label>
                  <input required value={newPatient.name} onChange={e => setNewPatient({...newPatient, name: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm shadow-inner" placeholder="Nome do Paciente" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 flex items-center gap-2"><Fingerprint size={12}/> CPF</label>
                  <input required value={newPatient.cpf} onChange={e => setNewPatient({...newPatient, cpf: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm shadow-inner" placeholder="000.000.000-00" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 flex items-center gap-2"><Calendar size={12}/> Data de Nascimento</label>
                  <input type="date" value={newPatient.birthDate} onChange={e => setNewPatient({...newPatient, birthDate: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 flex items-center gap-2"><Phone size={12}/> Telefone / WhatsApp</label>
                  <input value={newPatient.phone} onChange={e => setNewPatient({...newPatient, phone: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm shadow-inner" placeholder="(00) 00000-0000" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 flex items-center gap-2"><Mail size={12}/> E-mail</label>
                  <input type="email" value={newPatient.email} onChange={e => setNewPatient({...newPatient, email: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm shadow-inner" placeholder="email@exemplo.com" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 flex items-center gap-2"><MapPin size={12}/> Endereço</label>
                  <input value={newPatient.address} onChange={e => setNewPatient({...newPatient, address: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm shadow-inner" placeholder="Logradouro, Nº, Bairro, Cidade - UF" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 flex items-center gap-2"><Clipboard size={12}/> Queixa Inicial / Histórico</label>
                  <textarea value={newPatient.history} onChange={e => setNewPatient({...newPatient, history: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-500 font-medium text-sm shadow-inner min-h-[100px] resize-none" placeholder="Breve resumo da demanda clínica inicial..." />
                </div>
              </div>

              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl flex items-start gap-3">
                 <Info className="text-blue-600 shrink-0" size={18} />
                 <p className="text-[10px] font-medium text-blue-800 dark:text-blue-400 italic">Ao salvar, o sistema preparará o dossiê clínico e habilitará a triagem digital para este paciente.</p>
              </div>
            </form>

            <footer className="p-8 bg-gray-50 dark:bg-gray-800/50 border-t dark:border-gray-800 flex gap-4">
               <button type="button" onClick={() => setIsNewPatientModalOpen(false)} className="flex-1 py-4 font-black text-[10px] uppercase text-gray-400 hover:text-gray-600 transition-colors">Cancelar</button>
               <button 
                onClick={handleCreatePatient}
                className="flex-2 px-10 py-4 bg-blue-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 hover:bg-blue-700 transition-all active:scale-95"
               >
                <Save size={18} />
                <span>Salvar Cadastro</span>
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* MODAL MIGRACAO LOTE (Mantido) */}
      {isImportModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-4xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col h-[85vh] animate-in zoom-in">
            <header className="p-8 border-b dark:border-gray-800 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-2xl text-blue-600 shadow-sm"><Database size={24}/></div>
                <div>
                  <h2 className="text-xl font-black uppercase tracking-tighter">Migração Clínica Inteligente</h2>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Parser de Dados Seguro via IA</p>
                </div>
              </div>
              <button onClick={() => setIsImportModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </header>
            
            <div className="p-8 flex-1 flex flex-col space-y-6 overflow-hidden">
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 rounded-2xl flex items-start gap-3">
                 <AlertTriangle className="text-amber-600 shrink-0" size={18} />
                 <p className="text-[10px] font-medium text-amber-800 dark:text-amber-400 italic">Respeitando janela de cota gratuita: Processamento sequencial com intervalo de 35s entre blocos para evitar bloqueios.</p>
              </div>

              {isImporting && (
                <div className="flex items-center gap-4 p-5 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-3xl animate-pulse">
                  <RefreshCw className="animate-spin text-blue-600" size={24} />
                  <div className="flex-1">
                    <p className="text-[10px] font-black uppercase text-blue-800 dark:text-blue-300">Migrando:</p>
                    <p className="text-sm font-black text-gray-800 dark:text-white uppercase truncate">{importStats.currentName}</p>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    {importStats.timeLeft > 0 && (
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-gray-800 rounded-xl border">
                        <Clock size={12} className="text-amber-500" />
                        <span className="text-[10px] font-black text-amber-500">{importStats.timeLeft}s</span>
                      </div>
                    )}
                    <p className="text-xs font-black text-blue-600">{importStats.current} / {importStats.total}</p>
                  </div>
                </div>
              )}
              <textarea 
                value={importData} 
                onChange={e => setImportData(e.target.value)} 
                disabled={isImporting}
                placeholder="Cole aqui o texto dos prontuários médicos legados... (Formatos: PRONTUÁRIO:, NOME:, PACIENTE:)" 
                className="flex-1 bg-gray-50 dark:bg-gray-800 p-8 rounded-[2rem] font-medium text-xs outline-none resize-none shadow-inner border-none focus:ring-2 focus:ring-blue-100" 
              />
            </div>

            <footer className="p-8 bg-gray-50 dark:bg-gray-800/50 border-t dark:border-gray-800">
               <button 
                onClick={handleBulkImport} 
                disabled={isImporting || !importData.trim()} 
                className="w-full py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-sm uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 disabled:opacity-50 transition-all"
               >
                {isImporting ? <RefreshCw className="animate-spin" size={20} /> : <Sparkles size={20}/>}
                <span>{isImporting ? 'Ingestão IA Ativa...' : 'Iniciar Migração em Lote'}</span>
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientList;
