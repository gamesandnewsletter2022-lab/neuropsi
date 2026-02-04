
import React, { useEffect, useState } from 'react';
import { 
  Users, Calendar, TrendingUp, AlertTriangle, ArrowRight, Brain, 
  Target, Sparkles, Activity, Clock, ShieldCheck, MessageCircle 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar as RadarArea 
} from 'recharts';
import { dataService } from '../services/dataService';

const Dashboard: React.FC<{ onSelectPatient: (id: string) => void }> = ({ onSelectPatient }) => {
  const [stats, setStats] = useState({ totalPatients: 0, appointmentsToday: 0, pendingTcle: 0, highRisk: 0 });
  const [recentPatients, setRecentPatients] = useState<any[]>([]);

  useEffect(() => {
    const patients = dataService.getPatients();
    const appointments = dataService.getAppointments();
    const evos = dataService.getEvolutions('all');
    
    setStats({
      totalPatients: patients.length,
      appointmentsToday: appointments.filter(a => new Date(a.date).toDateString() === new Date().toDateString()).length,
      pendingTcle: patients.filter(p => !p.tcleStatus || p.tcleStatus === 'unsigned').length,
      highRisk: evos.filter(e => e.risk === 'high').length
    });
    setRecentPatients(patients.slice(0, 5));
  }, []);

  return (
    <div className="space-y-8 pb-10 animate-in fade-in duration-700">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={Users} label="Pacientes Ativos" value={stats.totalPatients} color="blue" />
        <StatCard icon={Calendar} label="Agenda de Hoje" value={stats.appointmentsToday} color="green" />
        <StatCard icon={ShieldCheck} label="Pendências TCLE" value={stats.pendingTcle} color="purple" />
        <StatCard icon={AlertTriangle} label="Alertas de Risco" value={stats.highRisk} color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white dark:bg-gray-900 p-10 rounded-[2.5rem] border shadow-sm space-y-10">
           <div className="flex justify-between items-center">
             <h3 className="text-xs font-black uppercase text-gray-400 tracking-widest flex items-center gap-2"><Sparkles size={16}/> Insights da Clínica</h3>
             <button className="text-[10px] font-black uppercase text-blue-600">Ver Relatório Completo</button>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-[2rem] border border-blue-100">
                <p className="text-[10px] font-black uppercase text-blue-600 mb-3">Otimização de Agenda</p>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">A IA sugere realocar 2 consultas para quarta-feira para melhor fluxo de caixa.</p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-[2rem] border border-purple-100">
                <p className="text-[10px] font-black uppercase text-purple-600 mb-3">Engajamento Digital</p>
                <p className="text-sm font-medium text-purple-900 dark:text-purple-100">85% dos novos pacientes completaram a triagem via WhatsApp nas primeiras 24h.</p>
              </div>
           </div>

           <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[{n:'Seg',v:10},{n:'Ter',v:15},{n:'Qua',v:8},{n:'Qui',v:20},{n:'Sex',v:12}]}>
                  <XAxis dataKey="n" stroke="#9ca3af" fontSize={10} fontWeight="bold" />
                  <YAxis hide />
                  <Tooltip />
                  <Area type="monotone" dataKey="v" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} strokeWidth={4} />
                </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm">
           <h3 className="text-[10px] font-black uppercase text-gray-400 mb-8 tracking-widest flex items-center gap-2"><Clock size={16}/> Casos Recentes</h3>
           <div className="space-y-4">
              {recentPatients.map(p => (
                <div key={p.id} onClick={() => onSelectPatient(p.id)} className="flex items-center justify-between p-4 rounded-2xl hover:bg-gray-50 cursor-pointer transition-all border border-transparent hover:border-blue-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center font-black text-blue-600">{p.name.charAt(0)}</div>
                    <div>
                      <p className="font-bold text-sm">{p.name}</p>
                      <p className="text-[9px] text-gray-400 uppercase font-black">{p.status}</p>
                    </div>
                  </div>
                  <ArrowRight size={18} className="text-gray-300" />
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, color }: any) => {
  const c: any = { 
    blue: 'text-blue-600 bg-blue-50 border-blue-100', 
    green: 'text-green-600 bg-green-50 border-green-100', 
    purple: 'text-purple-600 bg-purple-50 border-purple-100', 
    red: 'text-red-600 bg-red-50 border-red-100' 
  };
  return (
    <div className={`bg-white dark:bg-gray-900 p-6 rounded-[2rem] border-2 shadow-sm ${c[color]}`}>
      <div className="p-3 rounded-xl inline-block mb-4 bg-white dark:bg-gray-800 shadow-sm"><Icon size={20} /></div>
      <p className="text-gray-400 text-[9px] font-black uppercase tracking-widest mb-1">{label}</p>
      <h4 className="text-2xl font-black text-gray-900 dark:text-white">{value}</h4>
    </div>
  );
};

export default Dashboard;
