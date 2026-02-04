
import React, { useState, useRef, useEffect } from 'react';
import { 
  Video, Mic, MicOff, Camera, CameraOff, PhoneOff, RefreshCw, Zap, Brain, 
  Activity, MessageSquare, ShieldCheck, Smartphone, User, UserCheck, 
  Smile, Frown, Meh, AlertCircle, Thermometer, Info, Settings, DollarSign,
  FileText, CheckCircle2, Clock, ShieldAlert, BarChart3, TrendingUp,
  X, Save
} from 'lucide-react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { dataService } from '../services/dataService';
import { Patient, TelemedConfig } from '../types';

function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const Telemedicine: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showTcle, setShowTcle] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [config, setConfig] = useState<TelemedConfig>(dataService.getTelemedConfig());
  
  // Session Stats
  const [sessionTime, setSessionTime] = useState(0);
  const [bioStats, setBioStats] = useState({ 
    mood: "Estável", 
    anxiety: 10, 
    depression: 5, 
    label: "Aguardando início do fluxo...", 
    facs: [] as {au: string, label: string, intensity: number}[] 
  });
  const [logs, setLogs] = useState<{ speaker: string, text: string, time: string }[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => { 
    setPatients(dataService.getPatients()); 
    return () => {
      if (frameIntervalRef.current) window.clearInterval(frameIntervalRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const startSession = async () => {
    if (!selectedPatient) return;
    
    // Validar TCLE antes de tudo
    if (!selectedPatient.telemedTcleAccepted) {
      setShowTcle(true);
      return;
    }

    setIsConnecting(true);
    setLogs([]);
    setSessionTime(0);
    nextStartTimeRef.current = 0;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { max: 30 } } 
      });
      if (videoRef.current) videoRef.current.srcObject = stream;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputAudioContextRef.current = outputCtx;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsConnecting(false); 
            setIsActive(true);
            
            // Iniciar cronômetro de faturamento
            timerRef.current = window.setInterval(() => {
              setSessionTime(prev => prev + 1);
            }, 1000);

            const source = inputCtx.createMediaStreamSource(stream);
            const scriptNode = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptNode.onaudioprocess = (e) => {
              const data = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(data.length);
              for (let i = 0; i < data.length; i++) int16[i] = data[i] * 32768;
              sessionPromise.then(s => s.sendRealtimeInput({ 
                media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } 
              }));
            };
            source.connect(scriptNode); 
            scriptNode.connect(inputCtx.destination);
            
            // Stream de vídeo (1 frame por segundo para análise FACS)
            frameIntervalRef.current = window.setInterval(() => {
              if (canvasRef.current && videoRef.current && videoRef.current.readyState === 4) {
                const ctx = canvasRef.current.getContext('2d');
                if (ctx) {
                  ctx.drawImage(videoRef.current, 0, 0, 640, 360);
                  canvasRef.current.toBlob(blob => {
                    if (blob) {
                      const reader = new FileReader();
                      reader.readAsDataURL(blob);
                      reader.onloadend = () => {
                        const base64Data = (reader.result as string).split(',')[1];
                        sessionPromise.then(s => s.sendRealtimeInput({ 
                          media: { data: base64Data, mimeType: 'image/jpeg' } 
                        }));
                      };
                    }
                  }, 'image/jpeg', 0.6);
                }
              }
            }, 1000);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            // Processar Transcrições
            if (msg.serverContent?.inputTranscription) {
              const text = msg.serverContent.inputTranscription.text;
              if (text) setLogs(p => [...p, { speaker: 'Médico', text, time }]);
            }

            if (msg.serverContent?.outputTranscription) {
              const text = msg.serverContent.outputTranscription.text;
              if (text) setLogs(p => [...p, { speaker: selectedPatient.name, text, time }]);
            }
            
            // Processar Áudio de Saída
            const base64Audio = msg.serverContent?.modelTurn?.parts.find(p => p.inlineData)?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const buf = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current, 24000);
              const source = outputAudioContextRef.current.createBufferSource();
              source.buffer = buf;
              source.connect(outputAudioContextRef.current.destination);
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buf.duration;
            }

            // Processar Biometria IA (JSON FACS)
            const textParts = msg.serverContent?.modelTurn?.parts.filter(p => p.text);
            textParts?.forEach(part => {
              if (part.text && part.text.includes('[BIO]:')) {
                try {
                  const jsonStr = part.text.split('[BIO]:')[1].trim();
                  const json = JSON.parse(jsonStr);
                  setBioStats({ 
                    mood: json.mood || "Neutro", 
                    anxiety: json.anxiety_score || 0,
                    depression: json.depression_score || 0,
                    label: json.insight || "Analisando fluxo emocional...", 
                    facs: json.facs_details || [] 
                  });
                } catch (e) {
                  console.debug("Erro ao parsear biometria avançada");
                }
              }
            });
          },
          onerror: (e) => {
            console.error('Telemed connection error:', e);
            stopSession();
          },
          onclose: () => {
            console.warn('Telemed connection closed');
            stopSession();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { 
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } 
          },
          inputAudioTranscription: {}, 
          outputAudioTranscription: {},
          systemInstruction: `Você é um Analista de Microexpressões Faciais (FACS) em uma sessão de telemedicina para o paciente ${selectedPatient.name}.
          MISSÃO: Identificar marcadores sutis de ANSIEDADE e DEPRESSÃO em tempo real.
          
          MARCADORES DE ANSIEDADE:
          - AU1+AU2 (Sobrancelhas erguidas e unidas)
          - AU5 (Olhos arregalados / Esclera visível)
          - AU20 (Estiramento labial horizontal)
          - AU26 (Mandíbula caída / tensão de pescoço)
          - Piscar excessivo e micro-tremores labiais.

          MARCADORES DE DEPRESSÃO:
          - AU1+AU4 (A "unidade de angústia" de Darwin: sobrancelhas unidas e elevadas internamente)
          - AU15 (Depressor do canto da boca - tristeza profunda)
          - AU17 (Elevação do mento / queixo tenso)
          - Olhar persistente para baixo e afeto embotado (redução drástica de movimentos).

          SAÍDA DE DADOS:
          Sempre que houver uma mudança significativa, retorne um JSON precedido por [BIO]:.
          Ex: [BIO]: {"mood": "Tenso", "anxiety_score": 75, "depression_score": 10, "insight": "Forte ativação de AU1+2 ao citar familiares.", "facs_details": [{"au": "AU5", "label": "Olhar de Medo", "intensity": 80}]}
          `
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (e) {
      alert("Falha ao iniciar telemedicina. Verifique permissões.");
      setIsConnecting(false);
    }
  };

  const stopSession = () => {
    setIsActive(false); 
    setIsConnecting(false);
    if (frameIntervalRef.current) window.clearInterval(frameIntervalRef.current);
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (sessionRef.current) sessionRef.current.close();
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    }
  };

  const handleAcceptTcle = () => {
    if (selectedPatient) {
      const updated = { ...selectedPatient, telemedTcleAccepted: true };
      dataService.savePatient(updated);
      setSelectedPatient(updated);
      setShowTcle(false);
      startSession();
    }
  };

  const calculateCost = () => {
    const blocks = Math.ceil((sessionTime || 1) / 300); // Blocos de 5 min (300s)
    return (blocks * config.valuePerBlock).toLocaleString('pt-BR', { style: 'currency', currency: config.currency });
  };

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-full flex flex-col space-y-6 max-w-[1600px] mx-auto pb-10">
      <header className="bg-white dark:bg-gray-900 p-6 rounded-[2.5rem] border shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center space-x-4">
          <div className={`p-4 rounded-3xl ${isActive ? 'bg-red-600 animate-pulse' : 'bg-gray-100 text-gray-400 dark:bg-gray-800'}`}>
            <Video className="text-white" size={24} />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase tracking-tighter">NeuroTelemed Hub</h2>
            <div className="flex items-center gap-2">
              <span className={`flex h-2 w-2 rounded-full ${isActive ? 'bg-green-500 animate-ping' : 'bg-gray-300'}`} />
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                FACS Core & Billing Active
              </p>
            </div>
          </div>
        </div>

        {!isActive ? (
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <select 
              value={selectedPatient?.id || ''} 
              onChange={e => setSelectedPatient(patients.find(p => p.id === e.target.value) || null)} 
              className="bg-gray-50 dark:bg-gray-800 rounded-xl px-4 py-3 text-xs font-black uppercase border-none outline-none focus:ring-2 focus:ring-blue-500 shadow-inner min-w-[200px]"
            >
              <option value="">Selecione o Paciente</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button 
              onClick={() => setShowSettings(true)}
              className="p-3 bg-gray-50 dark:bg-gray-800 text-gray-500 rounded-xl hover:bg-gray-100 transition-all"
            >
              <Settings size={20} />
            </button>
            <button 
              onClick={startSession} 
              disabled={!selectedPatient || isConnecting} 
              className="bg-blue-600 text-white px-8 py-3.5 rounded-2xl font-black text-[10px] uppercase flex items-center justify-center gap-3 shadow-xl hover:bg-blue-700 transition-all disabled:opacity-50 active:scale-95"
            >
              {isConnecting ? <RefreshCw className="animate-spin" size={16} /> : <Zap size={16}/>} 
              Iniciar Consulta IA
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 px-6 py-3 bg-gray-100 dark:bg-gray-800 rounded-2xl border">
               <div className="text-center">
                 <p className="text-[8px] font-black uppercase text-gray-400 mb-0.5">Tempo</p>
                 <p className="text-sm font-black font-mono">{formatTime(sessionTime)}</p>
               </div>
               <div className="h-8 w-px bg-gray-300 dark:bg-gray-700 mx-2" />
               <div className="text-center">
                 <p className="text-[8px] font-black uppercase text-gray-400 mb-0.5">Honorários IA</p>
                 <p className="text-sm font-black text-green-600">{calculateCost()}</p>
               </div>
            </div>
            <button 
              onClick={stopSession} 
              className="bg-red-600 text-white px-8 py-3.5 rounded-2xl font-black text-[10px] uppercase flex items-center gap-3 shadow-xl hover:bg-red-700 transition-all active:scale-95"
            >
              <PhoneOff size={20}/> Encerrar
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        <div className="lg:col-span-8 bg-black rounded-[3rem] overflow-hidden relative border-8 border-gray-100 dark:border-gray-800 shadow-inner group">
          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <canvas ref={canvasRef} className="hidden" width="640" height="360" />
          
          {isActive && (
            <div className="absolute inset-0 pointer-events-none p-10 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                 <div className="bg-black/60 backdrop-blur-2xl p-6 rounded-[2.5rem] border border-white/10 text-white space-y-6 w-80 animate-in fade-in slide-in-from-left">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-600 rounded-xl"><Activity size={16} className="animate-pulse"/></div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Bio-Decode FACS</span>
                    </div>
                    
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <div className="flex justify-between text-[9px] font-black uppercase tracking-tighter">
                          <span className="text-amber-400">Nível de Ansiedade</span>
                          <span className={bioStats.anxiety > 70 ? 'text-red-500 animate-pulse' : ''}>{bioStats.anxiety}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-1000 ${bioStats.anxiety > 70 ? 'bg-red-500' : 'bg-amber-500'}`} style={{width: `${bioStats.anxiety}%`}} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-[9px] font-black uppercase tracking-tighter">
                          <span className="text-blue-400">Indicador Depressivo</span>
                          <span className={bioStats.depression > 70 ? 'text-red-500 animate-pulse' : ''}>{bioStats.depression}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-1000 ${bioStats.depression > 70 ? 'bg-red-500' : 'bg-blue-500'}`} style={{width: `${bioStats.depression}%`}} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5 mt-4">
                      {bioStats.facs.length > 0 ? bioStats.facs.map((f, i) => (
                        <div key={i} className="px-3 py-1.5 bg-white/5 rounded-xl text-[8px] font-black uppercase border border-white/10 flex flex-col gap-1">
                          <div className="flex items-center gap-1 text-blue-400"><Zap size={10}/> {f.label}</div>
                          <div className="w-full h-0.5 bg-white/10 rounded-full">
                            <div className="h-full bg-blue-500" style={{width: `${f.intensity}%`}} />
                          </div>
                        </div>
                      )) : <span className="text-[8px] font-bold text-gray-500 uppercase italic">Calibrando FACS dinâmico...</span>}
                    </div>
                 </div>

                 <div className="bg-green-500/90 text-white px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase flex items-center gap-2 shadow-2xl backdrop-blur-md">
                    <ShieldCheck size={16}/> Protocolo Seguro Ativo
                 </div>
              </div>

              <div className="flex justify-center">
                 <div className="bg-black/80 backdrop-blur-2xl p-6 rounded-[2.5rem] border border-white/10 text-white text-center max-w-xl shadow-2xl animate-in slide-in-from-bottom border-b-blue-500 border-b-4">
                    <p className="text-[9px] font-black uppercase text-blue-400 mb-2 flex items-center justify-center gap-2 tracking-[0.2em]">
                      <Brain size={14}/> Diagnóstico Facial em Tempo Real
                    </p>
                    <p className="text-sm italic font-medium leading-relaxed opacity-90">"{bioStats.label}"</p>
                 </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col bg-white dark:bg-gray-900 rounded-[3rem] border shadow-sm overflow-hidden border-gray-100 dark:border-gray-800">
          <header className="p-6 border-b flex items-center justify-between bg-gray-50 dark:bg-gray-800/30">
            <div className="flex items-center gap-3">
              <MessageSquare size={20} className="text-blue-600" />
              <h3 className="text-[10px] font-black uppercase text-gray-500 tracking-widest">Diarização Live</h3>
            </div>
            <div className="px-3 py-1 bg-blue-100 dark:bg-blue-900/50 rounded-full text-[9px] font-black uppercase text-blue-600 shadow-sm">Gemini Audio Core</div>
          </header>
          
          <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar bg-gray-50/20 dark:bg-gray-950/20">
            {logs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-30 space-y-4">
                 <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                    <RefreshCw size={32} className={isActive ? 'animate-spin text-blue-600' : 'text-gray-400'} />
                 </div>
                 <p className="text-[10px] font-black uppercase tracking-widest">Aguardando conversação...</p>
              </div>
            ) : logs.map((log, i) => (
              <div key={i} className={`flex flex-col ${log.speaker === 'Médico' ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${log.speaker === 'Médico' ? 'bg-blue-600 text-white shadow-lg' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 dark:shadow-none'}`}>
                    {log.speaker}
                  </span>
                  <span className="text-[8px] font-bold text-gray-400">{log.time}</span>
                </div>
                <div className={`max-w-[90%] p-5 rounded-[1.5rem] text-sm font-medium leading-relaxed shadow-sm transition-all ${log.speaker === 'Médico' ? 'bg-blue-50 text-blue-900 rounded-tr-none border border-blue-100' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tl-none border border-gray-100 dark:border-gray-700'}`}>
                  {log.text}
                </div>
              </div>
            ))}
          </div>

          <footer className="p-8 bg-white dark:bg-gray-900 border-t flex flex-col gap-6">
             <div className="grid grid-cols-2 gap-3">
               <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border flex flex-col items-center justify-center text-center group hover:bg-blue-50 transition-colors">
                  <span className="text-[8px] font-black text-gray-400 uppercase mb-2 tracking-widest">Humor Dominante</span>
                  <span className="text-xs font-black text-blue-600 uppercase">{bioStats.mood}</span>
               </div>
               <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border flex flex-col items-center justify-center text-center group hover:bg-blue-50 transition-colors">
                  <span className="text-[8px] font-black text-gray-400 uppercase mb-2 tracking-widest">Taxa de Amostragem</span>
                  <span className="text-xs font-black text-blue-600 uppercase">FACS High</span>
               </div>
             </div>
             
             <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/30">
                <div className="flex items-center gap-3">
                   <ShieldAlert size={16} className="text-blue-600 animate-pulse"/>
                   <span className="text-[9px] font-black uppercase text-blue-900 dark:text-blue-300">Intensidade Clínica Ativa</span>
                </div>
                <div className="text-[8px] font-black uppercase text-blue-600">Sincronizado</div>
             </div>
          </footer>
        </div>
      </div>

      {/* TCLE MODAL */}
      {showTcle && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-[3rem] p-10 shadow-2xl border animate-in zoom-in">
             <header className="flex items-center gap-4 mb-8">
                <div className="p-4 bg-blue-600 rounded-2xl text-white shadow-xl"><FileText size={24}/></div>
                <div>
                   <h3 className="text-xl font-black uppercase tracking-tighter">Termo de Consentimento Livre e Esclarecido (TCLE)</h3>
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Módulo Telemedicina IA & Faturamento</p>
                </div>
             </header>
             <div className="bg-gray-50 dark:bg-gray-800 p-8 rounded-[2.5rem] h-64 overflow-y-auto custom-scrollbar border shadow-inner mb-8">
                <div className="text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400 space-y-4">
                  <p className="font-bold text-gray-900 dark:text-white uppercase text-[10px]">1. USO DE INTELIGÊNCIA ARTIFICIAL</p>
                  <p>{config.tcleText}</p>
                  <p className="font-bold text-gray-900 dark:text-white uppercase text-[10px]">2. POLÍTICA DE COBRANÇA</p>
                  <p>O valor do atendimento é calculado por blocos de 5 minutos, sendo o valor atual de {config.valuePerBlock.toLocaleString('pt-BR', { style: 'currency', currency: config.currency })} por bloco. O cronômetro de faturamento inicia após o aceite deste termo.</p>
                  <p className="font-bold text-gray-900 dark:text-white uppercase text-[10px]">3. PRIVACIDADE E FACS</p>
                  <p>A análise de microexpressões faciais (FACS) é processada para fins exclusivamente diagnósticos e de suporte à decisão clínica, não sendo armazenada de forma identificável fora do prontuário médico seguro.</p>
                </div>
             </div>
             <div className="flex gap-4">
                <button onClick={() => setShowTcle(false)} className="flex-1 py-4 font-black text-[10px] uppercase text-gray-400 hover:text-gray-600 transition-colors">Cancelar Atendimento</button>
                <button onClick={handleAcceptTcle} className="flex-1 py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 hover:bg-blue-700 transition-all active:scale-95">
                   <CheckCircle2 size={18}/> Aceitar e Iniciar Consulta
                </button>
             </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[3rem] p-10 shadow-2xl animate-in zoom-in border border-gray-100">
             <div className="flex justify-between items-center mb-10">
                <div className="flex items-center gap-3">
                  <Settings size={20} className="text-blue-600" />
                  <h3 className="text-xl font-black uppercase tracking-tighter">Ajustes Telemedicina</h3>
                </div>
                {/* Fixed: Added missing X icon import */}
                <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={24}/></button>
             </div>
             <div className="space-y-8">
                <div className="space-y-3">
                   <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Tarifação por Bloco (5 Minutos)</label>
                   <div className="flex items-center bg-gray-50 dark:bg-gray-800 rounded-2xl p-5 border shadow-inner group focus-within:ring-2 focus-within:ring-blue-500 transition-all">
                      <DollarSign size={18} className="text-blue-500 mr-3"/>
                      <input 
                        type="number" 
                        value={config.valuePerBlock}
                        onChange={e => setConfig({...config, valuePerBlock: parseFloat(e.target.value)})}
                        className="bg-transparent border-none w-full font-black text-sm outline-none"
                      />
                   </div>
                </div>
                <div className="space-y-3">
                   <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Modelo Global do TCLE</label>
                   <textarea 
                     value={config.tcleText}
                     onChange={e => setConfig({...config, tcleText: e.target.value})}
                     className="w-full h-40 bg-gray-50 dark:bg-gray-800 rounded-[1.5rem] p-5 font-medium text-xs border shadow-inner outline-none resize-none focus:ring-2 focus:ring-blue-500 transition-all"
                   />
                </div>
                <button 
                  onClick={() => { dataService.saveTelemedConfig(config); setShowSettings(false); }}
                  className="w-full py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                >
                  {/* Fixed: Added missing Save icon import */}
                  <Save size={16}/> Salvar Configurações
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Telemedicine;
