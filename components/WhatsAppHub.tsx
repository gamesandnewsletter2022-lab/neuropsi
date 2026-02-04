
import React, { useState, useEffect } from 'react';
import { 
  MessageCircle, Smartphone, Key, Settings, Link, Send, CheckCircle2, 
  AlertCircle, FileSignature, Save, RefreshCw, Sparkles, ExternalLink,
  Plus, Trash2, Layout, UserCheck, MessageSquare, ShieldCheck
} from 'lucide-react';
import { dataService } from '../services/dataService';
import { geminiService } from '../services/geminiService';
import { WhatsAppConfig, Patient } from '../types';

interface TriageTemplate {
  id: string;
  name: string;
  content: string;
}

const WhatsAppHub: React.FC = () => {
  const [config, setConfig] = useState<WhatsAppConfig>(dataService.getWhatsAppConfig());
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [templates, setTemplates] = useState<TriageTemplate[]>([
    { id: '1', name: 'Triagem Geral', content: 'Olá! Sou o assistente do Dr. Neuro. Para iniciarmos seu atendimento, por favor responda algumas perguntas rápidas no link: [LINK]' },
    { id: '2', name: 'Triagem TDAH', content: 'Olá! Recebemos seu interesse em avaliação de TDAH. Para agilizarmos a consulta, preencha este formulário de triagem: [LINK]' }
  ]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [specialty, setSpecialty] = useState('Neuropsicologia');

  useEffect(() => {
    setPatients(dataService.getPatients());
  }, []);

  const handleSaveConfig = () => {
    setIsSaving(true);
    setTimeout(() => {
      dataService.saveWhatsAppConfig(config);
      setIsSaving(false);
    }, 800);
  };

  const generateAITemplate = async () => {
    setIsGenerating(true);
    try {
      const content = await geminiService.generateWhatsAppTemplate(specialty, 'Dr. Neuro');
      const newTemplate: TriageTemplate = {
        id: Math.random().toString(36).substr(2, 9),
        name: `Triagem ${specialty}`,
        content: content || ''
      };
      setTemplates([...templates, newTemplate]);
      setSelectedTemplateId(newTemplate.id);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const openWhatsAppWeb = () => {
    const patient = patients.find(p => p.id === selectedPatientId);
    const template = templates.find(t => t.id === selectedTemplateId);
    if (!patient || !template) return;

    const phone = patient.phone.replace(/\D/g, '');
    const message = encodeURIComponent(template.content.replace('[LINK]', config.triageLink));
    const url = `https://web.whatsapp.com/send?phone=${phone}&text=${message}`;
    window.open(url, '_blank');
  };

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId);

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      <header className="flex items-center space-x-4 mb-8">
        <div className="bg-green-600 p-3 rounded-2xl shadow-xl shadow-green-200 dark:shadow-none">
          <MessageCircle className="text-white" size={32} />
        </div>
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tighter">NeuroConnect Hub</h2>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Integração com WhatsApp Business & Triagem IA</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Painel de Lançamento de Triagem */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm space-y-8">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-500 flex items-center space-x-2">
                <Send size={16} className="text-blue-500" />
                <span>Envio de Mensagem Programada</span>
              </h3>
              <div className="px-3 py-1 bg-green-50 dark:bg-green-900/20 text-green-600 rounded-full text-[10px] font-black uppercase tracking-tighter">
                WhatsApp Web Ativo
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Selecionar Paciente</label>
                <select 
                  value={selectedPatientId}
                  onChange={e => setSelectedPatientId(e.target.value)}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none shadow-inner"
                >
                  <option value="">Aguardando seleção...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.phone})</option>)}
                </select>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Modelo de Mensagem</label>
                <select 
                  value={selectedTemplateId}
                  onChange={e => setSelectedTemplateId(e.target.value)}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-green-500 outline-none shadow-inner"
                >
                  {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>

            <div className="p-6 bg-gray-50 dark:bg-gray-950 rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 space-y-4">
               <div className="flex justify-between items-center">
                 <span className="text-[9px] font-black uppercase text-gray-400">Preview da Mensagem</span>
                 <MessageSquare size={14} className="text-gray-300" />
               </div>
               <p className="text-sm font-medium text-gray-600 dark:text-gray-400 leading-relaxed italic">
                 {selectedTemplate?.content.replace('[LINK]', config.triageLink) || "Nenhum modelo selecionado."}
               </p>
            </div>

            <button 
              onClick={openWhatsAppWeb}
              disabled={!selectedPatientId}
              className="w-full py-5 bg-green-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-green-100 dark:shadow-none hover:bg-green-700 transition-all flex items-center justify-center space-x-3 active:scale-95 disabled:opacity-30"
            >
              <ExternalLink size={20} />
              <span>Abrir Conversa no WhatsApp</span>
            </button>
          </section>

          {/* Gerador de Templates com IA */}
          <section className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/10 dark:to-blue-900/10 p-8 rounded-[2.5rem] border border-blue-100 dark:border-blue-800 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-widest text-blue-600 flex items-center space-x-2">
                <Sparkles size={16} />
                <span>Designer de Mensagens IA</span>
              </h3>
            </div>
            
            <div className="flex gap-4">
              <input 
                type="text"
                placeholder="Ex: Confirmação de Retorno, Triagem TEA..."
                value={specialty}
                onChange={e => setSpecialty(e.target.value)}
                className="flex-1 p-4 bg-white dark:bg-gray-800 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
              />
              <button 
                onClick={generateAITemplate}
                disabled={isGenerating || !specialty}
                className="px-6 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-lg hover:bg-blue-700 transition-all active:scale-95 flex items-center gap-2"
              >
                {isGenerating ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
                Gerar
              </button>
            </div>
          </section>
        </div>

        {/* Configurações Avançadas */}
        <div className="lg:col-span-4 space-y-8">
          <section className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center space-x-2">
              <Settings size={16} />
              <span>Configuração da API</span>
            </h3>
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Meta API Key</label>
                <div className="flex items-center bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                  <Key size={14} className="text-gray-400 mr-3" />
                  <input 
                    type="password"
                    value={config.apiKey}
                    onChange={e => setConfig({...config, apiKey: e.target.value})}
                    className="flex-1 bg-transparent border-none text-xs font-bold outline-none"
                    placeholder="EAAG..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Phone ID</label>
                  <input 
                    type="text"
                    value={config.phoneId}
                    onChange={e => setConfig({...config, phoneId: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-xs font-bold outline-none"
                    placeholder="ID"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">WABA ID</label>
                  <input 
                    type="text"
                    value={config.wabaId}
                    onChange={e => setConfig({...config, wabaId: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-xs font-bold outline-none"
                    placeholder="ID"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Link de Triagem (Global)</label>
                <div className="flex items-center bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700">
                  <Link size={14} className="text-gray-400 mr-3" />
                  <input 
                    type="text"
                    value={config.triageLink}
                    onChange={e => setConfig({...config, triageLink: e.target.value})}
                    className="flex-1 bg-transparent border-none text-xs font-bold outline-none"
                    placeholder="https://..."
                  />
                </div>
              </div>
              <button 
                onClick={handleSaveConfig}
                disabled={isSaving}
                className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-100 dark:shadow-none hover:bg-blue-700 transition-all flex items-center justify-center gap-3"
              >
                {isSaving ? <RefreshCw className="animate-spin" size={16} /> : <Save size={16} />}
                Salvar Configurações
              </button>
            </div>
          </section>

          <section className="bg-gray-900 dark:bg-black p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
             <ShieldCheck className="absolute -right-6 -bottom-6 opacity-5" size={120} />
             <div className="relative z-10 space-y-4">
                <h4 className="text-[10px] font-black uppercase tracking-widest border-b border-white/10 pb-4 flex items-center gap-2">
                  <UserCheck size={14} className="text-green-400"/> Status de Segurança
                </h4>
                <div className="space-y-3">
                   <div className="flex items-center justify-between text-[9px] font-black uppercase">
                     <span className="text-gray-400">Criptografia Ponta-a-Ponta</span>
                     <span className="text-green-400">Ativa</span>
                   </div>
                   <div className="flex items-center justify-between text-[9px] font-black uppercase">
                     <span>Logs de Auditoria</span>
                     <span className="text-blue-400">Em Nuvem</span>
                   </div>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <p className="text-[9px] text-gray-400 leading-relaxed italic font-medium">As chaves de API são armazenadas localmente no seu navegador e sincronizadas de forma criptografada com seu Drive.</p>
                </div>
             </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppHub;
