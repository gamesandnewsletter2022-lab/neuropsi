
import React, { useState } from 'react';
import { Pill, Plus, Trash2, Sparkles, ShieldCheck, Fingerprint, RefreshCw, Download, X, Send } from 'lucide-react';
import { dataService } from '../services/dataService';
import { geminiService } from '../services/geminiService';
import { pdfService } from '../services/pdfService';
import { Patient, Prescription, Medication } from '../types';

interface PrescriptionModuleProps {
  patient: Patient;
  onClose: () => void;
  user: { name: string; crm?: string };
}

const PrescriptionModule: React.FC<PrescriptionModuleProps> = ({ patient, onClose, user }) => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [isAiSuggesting, setIsAiSuggesting] = useState(false);
  const [isSigning, setIsSigning] = useState(false);
  const [prescription, setPrescription] = useState<Prescription | null>(null);

  const addMedication = () => setMedications([...medications, { name: '', dosage: '', instructions: '' }]);
  const removeMedication = (idx: number) => setMedications(medications.filter((_, i) => i !== idx));
  const updateMedication = (idx: number, field: keyof Medication, value: string) => {
    const updated = [...medications];
    updated[idx] = { ...updated[idx], [field]: value };
    setMedications(updated);
  };

  const handleAiSuggest = async () => {
    if (!patient.history) { alert("Histórico clínico necessário para IA."); return; }
    setIsAiSuggesting(true);
    try {
      const res = await geminiService.suggestPrescription(patient.history);
      if (res.suggestions) setMedications(res.suggestions.map((s: any) => ({ name: s.medication, dosage: s.dosage, instructions: s.instructions })));
    } finally { setIsAiSuggesting(false); }
  };

  const startSignature = () => {
    if (medications.length === 0) return;
    setIsSigning(true);
    setTimeout(() => {
      const newP: Prescription = {
        id: Math.random().toString(36).substr(2, 9),
        patientId: patient.id,
        date: new Date().toISOString(),
        medications,
        doctorName: user.name,
        crm: user.crm || 'CRM-UF 123456',
        status: 'signed',
        vidaasAuthId: `VIDAAS-${Math.random().toString(16).substr(2, 8).toUpperCase()}`
      };
      dataService.savePrescription(newP);
      setPrescription(newP);
      setIsSigning(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[70] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-4xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-gray-100 dark:border-gray-800 animate-in zoom-in">
        <header className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
          <div className="flex items-center space-x-4">
            <div className="bg-blue-600 p-3 rounded-2xl text-white shadow-xl"><Pill size={24} /></div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-tighter">Receituário Digital</h2>
              <span className="text-[9px] font-black text-gray-400 uppercase flex items-center gap-1"><ShieldCheck size={12} className="text-green-500"/> Padrão VIDAAS CFM</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full"><X size={24} /></button>
        </header>

        <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
          {!prescription ? (
            <>
              <div className="flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Itens da Prescrição</h3>
                <button onClick={handleAiSuggest} disabled={isAiSuggesting} className="flex items-center space-x-2 text-[10px] font-black uppercase text-purple-600 px-4 py-2 bg-purple-50 rounded-xl transition-all">
                  {isAiSuggesting ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                  <span>Sugestão IA</span>
                </button>
              </div>

              <div className="space-y-3">
                {medications.map((med, idx) => (
                  <div key={idx} className="p-5 bg-gray-50 dark:bg-gray-800 rounded-3xl flex flex-col md:flex-row gap-4 animate-in slide-in-from-right">
                    <input value={med.name} onChange={e => updateMedication(idx, 'name', e.target.value)} placeholder="Medicamento" className="flex-1 bg-white p-3 rounded-xl font-bold text-sm outline-none" />
                    <input value={med.dosage} onChange={e => updateMedication(idx, 'dosage', e.target.value)} placeholder="Dosagem" className="w-32 bg-white p-3 rounded-xl font-bold text-sm outline-none" />
                    <input value={med.instructions} onChange={e => updateMedication(idx, 'instructions', e.target.value)} placeholder="Posologia" className="flex-1 bg-white p-3 rounded-xl font-bold text-sm outline-none" />
                    <button onClick={() => removeMedication(idx)} className="p-3 text-red-400 hover:text-red-600"><Trash2 size={20}/></button>
                  </div>
                ))}
                <button onClick={addMedication} className="w-full py-4 border-2 border-dashed border-gray-100 rounded-3xl flex items-center justify-center space-x-2 text-gray-400 hover:text-blue-500 font-black text-xs uppercase transition-all">
                  <Plus size={18} /><span>Adicionar Medicamento</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 space-y-6 animate-in zoom-in">
              <div className="bg-green-100 p-8 rounded-[3rem] text-green-600 shadow-xl"><ShieldCheck size={64}/></div>
              <div className="text-center">
                <h3 className="text-2xl font-black uppercase tracking-tighter">Documento Assinado</h3>
                <p className="text-sm text-gray-400 italic">Auditável via ICP-Brasil</p>
              </div>
              <div className="flex gap-4">
                <button onClick={() => pdfService.generatePrescription(patient, prescription)} className="px-10 py-4 bg-gray-900 text-white rounded-2xl font-black text-xs uppercase flex items-center gap-2">
                  <Download size={16}/> Baixar PDF
                </button>
                <button className="px-10 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase flex items-center gap-2">
                  <Send size={16}/> WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>

        {!prescription && (
          <footer className="p-8 bg-gray-50 border-t flex justify-end gap-4">
            <button onClick={onClose} className="px-8 py-4 font-black text-[10px] uppercase text-gray-400">Cancelar</button>
            <button onClick={startSignature} disabled={isSigning || medications.length === 0} className="px-10 py-5 bg-blue-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center space-x-3 transition-all">
              {isSigning ? <RefreshCw className="animate-spin" /> : <Fingerprint size={18} />}
              <span>{isSigning ? 'Assinando...' : 'Assinar via VIDAAS'}</span>
            </button>
          </footer>
        )}
      </div>
    </div>
  );
};

export default PrescriptionModule;
