
import React, { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, FileText, Plus, X, PieChart as PieIcon, ArrowUpRight, ArrowDownRight, Download, Calendar } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dataService } from '../services/dataService';
import { FinancialTransaction } from '../types';

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

const Finance: React.FC = () => {
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({ description: '', amount: '', type: 'income', category: 'Sessão Clínica', paymentMethod: 'PIX' });

  useEffect(() => {
    setTransactions(dataService.getTransactions());
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const t: FinancialTransaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString().split('T')[0],
      description: form.description,
      amount: parseFloat(form.amount),
      type: form.type as any,
      category: form.category,
      paymentMethod: form.paymentMethod
    };
    dataService.saveTransaction(t);
    setTransactions([t, ...transactions]);
    setIsModalOpen(false);
    setForm({ description: '', amount: '', type: 'income', category: 'Sessão Clínica', paymentMethod: 'PIX' });
  };

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);

  const chartData = transactions.slice(0, 10).reverse().map(t => ({
    name: new Date(t.date).toLocaleDateString([], { day: '2-digit', month: 'short' }),
    valor: t.type === 'income' ? t.amount : -t.amount
  }));

  const pieData = [
    { name: 'Receitas', value: totalIncome },
    { name: 'Despesas', value: totalExpense }
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      <header className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tighter">Gestão Financeira</h2>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Fluxo de Caixa & Sustentabilidade</p>
        </div>
        <div className="flex space-x-2">
          <button onClick={() => dataService.exportBackup()} className="bg-white dark:bg-gray-800 border px-4 py-2.5 rounded-xl font-black text-[10px] uppercase shadow-sm flex items-center gap-2">
            <Download size={16} /> Exportar CSV
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase flex items-center gap-2 shadow-xl shadow-green-100"
          >
            <Plus size={16} /> Novo Lançamento
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FinCard label="Receita Bruta" value={`R$ ${totalIncome.toLocaleString('pt-BR')}`} trend="+12%" icon={ArrowUpRight} color="green" />
        <FinCard label="Custos Operacionais" value={`R$ ${totalExpense.toLocaleString('pt-BR')}`} trend="-2%" icon={ArrowDownRight} color="red" />
        <FinCard label="EBITDA / Saldo" value={`R$ ${(totalIncome - totalExpense).toLocaleString('pt-BR')}`} trend="OK" icon={DollarSign} color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm">
           <h3 className="text-[10px] font-black uppercase text-gray-400 mb-8 tracking-widest flex items-center gap-2"><TrendingUp size={16}/> Histórico de Movimentação</h3>
           <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#37415110" />
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} fontWeight="bold" />
                  <YAxis stroke="#9ca3af" fontSize={10} fontWeight="bold" />
                  <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', fontWeight: 'bold' }} />
                  <Area type="monotone" dataKey="valor" stroke="#3b82f6" fillOpacity={1} fill="url(#colorVal)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border shadow-sm flex flex-col items-center">
           <h3 className="text-[10px] font-black uppercase text-gray-400 mb-8 tracking-widest self-start flex items-center gap-2"><PieIcon size={16}/> Distribuição</h3>
           <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
           </div>
           <div className="w-full space-y-3 mt-4">
              <div className="flex justify-between items-center text-xs font-bold"><span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500"/> Receitas</span><span>{((totalIncome/(totalIncome+totalExpense||1))*100).toFixed(0)}%</span></div>
              <div className="flex justify-between items-center text-xs font-bold"><span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500"/> Despesas</span><span>{((totalExpense/(totalIncome+totalExpense||1))*100).toFixed(0)}%</span></div>
           </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border shadow-sm overflow-hidden">
        <table className="w-full text-left">
           <thead className="bg-gray-50 dark:bg-gray-800/50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
             <tr>
               <th className="px-8 py-5">Lançamento</th>
               <th className="px-8 py-5">Categoria</th>
               <th className="px-8 py-5">Método</th>
               <th className="px-8 py-5 text-right">Valor</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
             {transactions.length === 0 ? (
               <tr><td colSpan={4} className="px-8 py-20 text-center text-gray-400 font-bold uppercase text-xs">Sem movimentações recentes.</td></tr>
             ) : transactions.map(t => (
               <tr key={t.id} className="hover:bg-gray-50 transition-colors group">
                 <td className="px-8 py-5">
                   <p className="font-bold text-sm">{t.description}</p>
                   <p className="text-[10px] text-gray-400 font-bold">{new Date(t.date).toLocaleDateString()}</p>
                 </td>
                 <td className="px-8 py-5">
                   <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-lg text-[9px] font-black uppercase text-gray-500">{t.category}</span>
                 </td>
                 <td className="px-8 py-5 text-xs font-bold text-gray-500">{t.paymentMethod}</td>
                 <td className={`px-8 py-5 text-right font-black text-sm ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                   {t.type === 'income' ? '+' : '-'} R$ {t.amount.toLocaleString('pt-BR')}
                 </td>
               </tr>
             ))}
           </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[3rem] p-10 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-black uppercase tracking-tighter">Novo Lançamento</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-6">
               <div className="space-y-2">
                 <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Descrição</label>
                 <input required value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" placeholder="Ex: Pagamento Sessão João" />
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Valor (R$)</label>
                   <input required type="number" step="0.01" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tipo</label>
                   <select value={form.type} onChange={e => setForm({...form, type: e.target.value as any})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-blue-500">
                     <option value="income">Receita (+)</option>
                     <option value="expense">Despesa (-)</option>
                   </select>
                 </div>
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Categoria</label>
                    <input value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Método</label>
                    <select value={form.paymentMethod} onChange={e => setForm({...form, paymentMethod: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-blue-500">
                      <option value="PIX">PIX</option>
                      <option value="Cartão">Cartão</option>
                      <option value="Dinheiro">Dinheiro</option>
                      <option value="Transferência">Transferência</option>
                    </select>
                 </div>
               </div>
               <button type="submit" className="w-full py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all">
                 Confirmar Lançamento
               </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const FinCard = ({ label, value, trend, icon: Icon, color }: any) => {
  const styles: any = { 
    green: 'text-green-600 bg-green-50 dark:bg-green-900/30 border-green-100 dark:border-green-800', 
    red: 'text-red-600 bg-red-50 dark:bg-red-900/30 border-red-100 dark:border-red-800', 
    blue: 'text-blue-600 bg-blue-50 dark:bg-blue-900/30 border-blue-100 dark:border-blue-800' 
  };
  return (
    <div className={`bg-white dark:bg-gray-900 p-8 rounded-[2rem] border-2 shadow-sm flex flex-col items-center text-center ${styles[color]}`}>
      <div className={`p-4 rounded-2xl mb-6 ${styles[color]} border-none shadow-sm`}><Icon size={32} /></div>
      <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">{label}</p>
      <h4 className="text-2xl font-black mb-2 tracking-tighter">{value}</h4>
      <p className="text-[9px] font-black uppercase italic opacity-60">{trend}</p>
    </div>
  );
}

export default Finance;
