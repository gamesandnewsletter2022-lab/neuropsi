
import React, { useState } from 'react';
import { BrainCircuit, Lock, User, Info, Sparkles } from 'lucide-react';
import { UserRole } from '../types';

interface LoginProps {
  onLogin: (user: { name: string; role: UserRole }) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('Dr. Neuro');
  const [password, setPassword] = useState('');

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (password === 'admin123' || !password) { // Facilitando o acesso inicial
      onLogin({ name: username || 'Dr. Neuro', role: UserRole.PSYCHOLOGIST });
    } else {
      alert('Senha incorreta (use admin123)');
    }
  };

  const handleQuickAccess = () => {
    onLogin({ name: 'Dr. Neuro', role: UserRole.PSYCHOLOGIST });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-900 rounded-3xl shadow-2xl p-8 border border-gray-100 dark:border-gray-800">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 p-3 rounded-2xl mb-4 shadow-lg">
            <BrainCircuit className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold">NeuroPsiq Local</h1>
          <p className="text-gray-500 text-sm">Sistema Unificado de Gestão Clínica</p>
        </div>

        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800 flex items-start space-x-3">
          <Info className="text-blue-600 mt-0.5" size={18} />
          <div className="text-xs text-blue-700 dark:text-blue-300">
            <p className="font-bold uppercase mb-1">Credenciais de Demonstração</p>
            <p>Usuário: <strong>admin</strong></p>
            <p>Senha: <strong>admin123</strong></p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 uppercase ml-1">Usuário</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 uppercase ml-1">Senha</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                placeholder="admin123"
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 shadow-lg transition-all"
          >
            Entrar
          </button>
          
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-gray-100 dark:border-gray-800"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-[10px] uppercase font-bold">Ou</span>
            <div className="flex-grow border-t border-gray-100 dark:border-gray-800"></div>
          </div>

          <button 
            type="button"
            onClick={handleQuickAccess}
            className="w-full bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 py-3 rounded-xl font-bold border border-gray-200 dark:border-gray-700 hover:bg-gray-50 flex items-center justify-center space-x-2 transition-all"
          >
            <Sparkles size={18} className="text-blue-500" />
            <span>Acesso Rápido (Convidado)</span>
          </button>
        </form>

        <p className="mt-8 text-center text-[10px] text-gray-400 uppercase tracking-widest font-bold">
          NeuroPsiq v1.0 • Local Persistence Enabled
        </p>
      </div>
    </div>
  );
};

export default Login;
