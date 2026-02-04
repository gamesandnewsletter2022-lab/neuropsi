
import { Patient, Evolution, FinancialTransaction, Appointment, NeuroTest, CBTEntry, WhatsAppConfig, Prescription, TelemedConfig } from '../types';

const STORAGE_KEYS = {
  PATIENTS: 'neuropsiq_patients',
  EVOLUTIONS: 'neuropsiq_evolutions',
  FINANCE: 'neuropsiq_finance',
  APPOINTMENTS: 'neuropsiq_appointments',
  TESTS: 'neuropsiq_tests',
  CBT: 'neuropsiq_cbt',
  WHATSAPP: 'neuropsiq_whatsapp_config',
  LAST_SYNC: 'neuropsiq_last_sync',
  TELEMED_CONFIG: 'neuropsiq_telemed_config',
  PRESCRIPTIONS: 'neuropsiq_prescriptions',
  CBT_DRAFTS: 'neuropsiq_cbt_drafts'
};

const safeGet = <T>(key: string, defaultValue: T): T => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
  } catch (e) {
    console.error(`Error loading ${key}:`, e);
    return defaultValue;
  }
};

export const dataService = {
  // WhatsApp
  getWhatsAppConfig: (): WhatsAppConfig => safeGet(STORAGE_KEYS.WHATSAPP, {
    apiKey: '',
    phoneId: '',
    wabaId: '',
    welcomeMessage: 'Olá! Seja bem-vindo à clínica NeuroPsiq. Para agilizar seu atendimento, por favor preencha nossa triagem inicial.',
    triageLink: 'https://neuropsiq.app/triage/'
  }),
  saveWhatsAppConfig: (config: WhatsAppConfig) => localStorage.setItem(STORAGE_KEYS.WHATSAPP, JSON.stringify(config)),

  // Telemed Config
  getTelemedConfig: (): TelemedConfig => safeGet(STORAGE_KEYS.TELEMED_CONFIG, {
    valuePerBlock: 50,
    currency: 'BRL',
    tcleText: 'Eu, paciente, declaro que fui devidamente informado e concordo com a realização da teleconsulta através desta plataforma. Compreendo que a sessão será monitorada por inteligência artificial para análise clínica e que os custos são calculados com base no tempo de atendimento (blocos de 5 minutos).'
  }),
  saveTelemedConfig: (config: TelemedConfig) => localStorage.setItem(STORAGE_KEYS.TELEMED_CONFIG, JSON.stringify(config)),

  // Pacientes
  getPatients: (): Patient[] => safeGet<Patient[]>(STORAGE_KEYS.PATIENTS, []),
  savePatient: (patient: Patient) => {
    const patients = dataService.getPatients();
    const index = patients.findIndex(p => p.id === patient.id);
    const updatedPatient = { ...patient, updatedAt: new Date().toISOString() };
    if (index !== -1) {
      patients[index] = updatedPatient;
    } else {
      patients.unshift(updatedPatient);
    }
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
  },

  // Evoluções
  getEvolutions: (patientId: string): Evolution[] => {
    const all = safeGet<Evolution[]>(STORAGE_KEYS.EVOLUTIONS, []);
    const evos = patientId === 'all' ? all : all.filter(e => e.patientId === patientId);
    return evos.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },
  saveEvolution: (evolution: Evolution) => {
    const all = safeGet<Evolution[]>(STORAGE_KEYS.EVOLUTIONS, []);
    all.unshift({ ...evolution, isLocked: false });
    localStorage.setItem(STORAGE_KEYS.EVOLUTIONS, JSON.stringify(all));
  },

  // Prescrições
  getPrescriptions: (patientId: string): Prescription[] => {
    const all = safeGet<Prescription[]>(STORAGE_KEYS.PRESCRIPTIONS, []);
    return all.filter(p => p.patientId === patientId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },
  savePrescription: (prescription: Prescription) => {
    const all = safeGet<Prescription[]>(STORAGE_KEYS.PRESCRIPTIONS, []);
    all.unshift(prescription);
    localStorage.setItem(STORAGE_KEYS.PRESCRIPTIONS, JSON.stringify(all));
  },

  // Financeiro
  getTransactions: (): FinancialTransaction[] => safeGet<FinancialTransaction[]>(STORAGE_KEYS.FINANCE, []),
  saveTransaction: (t: FinancialTransaction) => {
    const all = dataService.getTransactions();
    all.unshift(t);
    localStorage.setItem(STORAGE_KEYS.FINANCE, JSON.stringify(all));
  },

  // Agenda
  getAppointments: (): Appointment[] => safeGet<Appointment[]>(STORAGE_KEYS.APPOINTMENTS, []),
  saveAppointment: (a: Appointment) => {
    const all = dataService.getAppointments();
    all.unshift({ ...a, status: a.status || 'scheduled' });
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(all));
  },
  updateAppointment: (appointment: Appointment) => {
    const appointments = dataService.getAppointments();
    const index = appointments.findIndex(a => a.id === appointment.id);
    if (index !== -1) {
      appointments[index] = appointment;
      localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(appointments));
    }
  },

  // Testes
  getTests: (patientId: string): NeuroTest[] => {
    const all = safeGet<NeuroTest[]>(STORAGE_KEYS.TESTS, []);
    return all.filter(t => t.patientId === patientId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },
  saveTest: (test: NeuroTest) => {
    const all = safeGet<NeuroTest[]>(STORAGE_KEYS.TESTS, []);
    all.unshift(test);
    localStorage.setItem(STORAGE_KEYS.TESTS, JSON.stringify(all));
  },

  // TCC
  getCBTSessions: (patientId: string): CBTEntry[] => {
    const all = safeGet<CBTEntry[]>(STORAGE_KEYS.CBT, []);
    return all.filter(e => e.patientId === patientId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },
  saveCBTEntry: (entry: CBTEntry) => {
    const all = safeGet<CBTEntry[]>(STORAGE_KEYS.CBT, []);
    all.unshift(entry);
    localStorage.setItem(STORAGE_KEYS.CBT, JSON.stringify(all));
  },
  
  getCBTDraft: (patientId: string): any => {
    const all = safeGet<Record<string, any>>(STORAGE_KEYS.CBT_DRAFTS, {});
    return all[patientId] || null;
  },
  saveCBTDraft: (patientId: string, draft: any) => {
    const all = safeGet<Record<string, any>>(STORAGE_KEYS.CBT_DRAFTS, {});
    all[patientId] = draft;
    localStorage.setItem(STORAGE_KEYS.CBT_DRAFTS, JSON.stringify(all));
  },

  // Sync & Backup
  getLastSync: (): string | null => localStorage.getItem(STORAGE_KEYS.LAST_SYNC),
  uploadToDrive: async () => {
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, new Date().toISOString());
        resolve();
      }, 800);
    });
  },

  exportBackup: () => {
    const data: Record<string, any> = {};
    Object.entries(STORAGE_KEYS).forEach(([_, key]) => {
      data[key] = localStorage.getItem(key);
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_neuropsiq_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  }
};
