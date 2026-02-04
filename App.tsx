
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  LayoutDashboard, 
  BrainCircuit, 
  Calendar, 
  DollarSign, 
  Menu,
  X,
  Plus,
  Moon,
  Sun,
  UserCircle,
  Video,
  Cloud,
  RefreshCw,
  MessageCircle,
  Search,
  Settings,
  Bell
} from 'lucide-react';
import { UserRole, AuthState } from './types';
import Dashboard from './components/Dashboard';
import PatientList from './components/PatientList';
import PatientProfile from './components/PatientProfile';
import NeuroIA from './components/NeuroIA';
import Finance from './components/Finance';
import Agenda from './components/Agenda';
import Telemedicine from './components/Telemedicine';
import WhatsAppHub from './components/WhatsAppHub';
import Login from './components/Login';
import AIChatbot from './components/AIChatbot';
import { dataService } from './services/dataService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [lastSync, setLastSync] = useState<string | null>(dataService.getLastSync());
  const [auth, setAuth] = useState<AuthState>({
    user: null,
    isAuthenticated: false
  });

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  useEffect(() => {
    if (auth.isAuthenticated) {
      const performSync = async () => {
        setIsSyncing(true);
        try {
          await dataService.uploadToDrive();
          setLastSync(new Date().toISOString());
        } finally {
          setIsSyncing(false);
        }
      };
      const interval = setInterval(performSync, 10 * 60 * 1000); 
      return () => clearInterval(interval);
    }
  }, [auth.isAuthenticated]);

  const handleSelectPatient = (id: string | null) => {
    setSelectedPatientId(id);
    if (id) setActiveTab('patient-detail');
    else setActiveTab('patients');
  };

  const handleLogin = (user: { name: string; role: UserRole; crm?: string }) => {
    setAuth({ user, isAuthenticated: true });
  };

  if (!auth.isAuthenticated) return <Login onLogin={handleLogin} />;

  const SidebarItem = ({ id, icon: Icon, label }: { id: string, icon: any, label: string }) => (
    <button
      onClick={() => {
        setActiveTab(id);
        setSelectedPatientId(null);
      }}
      className={`flex items-center space-x-3 w-full p-4 rounded-2xl transition-all ${
        activeTab === id || (id === 'patients' && activeTab === 'patient-detail')
          ? 'bg-blue-600 text-white shadow-xl scale-105 z-10' 
          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
      }`}
    >
      <Icon size={20} />
      <span className={`${!isSidebarOpen && 'hidden'} font-black text-xs tracking-widest uppercase`}>{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 transition-colors duration-300">
      <aside className={`${isSidebarOpen ? 'w-72' : 'w-24'} bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 transition-all duration-300 flex flex-col z-50`}>
        <div className="p-8 flex items-center justify-between">
          <div className={`flex items-center space-x-3 ${!isSidebarOpen && 'hidden'}`}>
            <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-200 dark:shadow-none"><BrainCircuit className="text-white" size={24} /></div>
            <span className="text-xl font-black tracking-tighter text-blue-600 uppercase italic">NeuroPsiq</span>
          </div>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors">
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto custom-scrollbar">
          <SidebarItem id="dashboard" icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem id="patients" icon={Users} label="Gestão de Casos" />
          <SidebarItem id="ai" icon={BrainCircuit} label="Inteligência IA" />
          <SidebarItem id="calendar" icon={Calendar} label="Agenda" />
          <SidebarItem id="telemedicine" icon={Video} label="Telemedicina" />
          <SidebarItem id="whatsapp" icon={MessageCircle} label="WhatsApp Bot" />
          <SidebarItem id="finance" icon={DollarSign} label="Financeiro" />
        </nav>

        <div className="p-6 space-y-4 border-t border-gray-50 dark:border-gray-800">
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="flex items-center space-x-4 w-full p-4 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-2xl transition-all">
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            <span className={!isSidebarOpen ? 'hidden' : 'text-[10px] font-black uppercase tracking-widest'}>{isDarkMode ? 'Modo Claro' : 'Modo Escuro'}</span>
          </button>
          <div className="flex items-center space-x-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700">
            <UserCircle size={36} className="text-blue-600 shadow-sm" />
            <div className={`flex-1 min-w-0 ${!isSidebarOpen && 'hidden'}`}>
              <p className="text-[11px] font-black truncate uppercase text-gray-800 dark:text-white leading-none mb-1">{auth.user?.name}</p>
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">{auth.user?.role}</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-24 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b flex items-center justify-between px-10 z-40 transition-colors">
          <div className="flex items-center space-x-8">
            <h1 className="text-xl font-black uppercase tracking-[0.2em] text-gray-400">
              {activeTab === 'patient-detail' ? 'Módulo Clínico' : activeTab === 'dashboard' ? 'Panorama Geral' : activeTab}
            </h1>
            <div className="flex items-center space-x-3 px-5 py-2.5 bg-gray-100 dark:bg-gray-800 rounded-full border border-white dark:border-gray-700 shadow-inner">
              {isSyncing ? <RefreshCw size={14} className="text-blue-500 animate-spin" /> : <Cloud size={14} className="text-green-500" />}
              <span className="text-[9px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                {isSyncing ? 'Sincronizando' : lastSync ? `Cloud OK: ${new Date(lastSync).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` : 'Offline'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-6">
             <div className="relative hidden lg:block group">
               <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={18} />
               <input 
                 type="text" 
                 placeholder="Buscar Paciente..." 
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
                 className="pl-12 pr-6 py-3.5 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-xs font-bold w-80 focus:ring-2 focus:ring-blue-500 outline-none shadow-inner transition-all group-focus-within:w-96"
               />
             </div>
             <button className="p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-2xl text-gray-400 relative">
               <Bell size={20} />
               <div className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-900" />
             </button>
             <button onClick={() => dataService.exportBackup()} className="p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-2xl text-gray-400">
               <Settings size={20} />
             </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10 bg-gray-50 dark:bg-gray-950 custom-scrollbar scroll-smooth">
          <div className="max-w-[1600px] mx-auto">
            {activeTab === 'dashboard' && <Dashboard onSelectPatient={handleSelectPatient} />}
            {activeTab === 'patients' && <PatientList onSelectPatient={handleSelectPatient} searchTerm={searchTerm} />}
            {activeTab === 'patient-detail' && <PatientProfile patientId={selectedPatientId} onBack={() => handleSelectPatient(null)} />}
            {activeTab === 'ai' && <NeuroIA />}
            {activeTab === 'calendar' && <Agenda />}
            {activeTab === 'telemedicine' && <Telemedicine />}
            {activeTab === 'whatsapp' && <WhatsAppHub />}
            {activeTab === 'finance' && <Finance />}
          </div>
        </div>
        
        <AIChatbot />
      </main>
    </div>
  );
}

export default App;
