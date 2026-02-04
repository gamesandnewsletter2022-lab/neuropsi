
export enum UserRole {
  ADMIN = 'ADMIN',
  PSYCHOLOGIST = 'PSICÓLOGO',
  SECRETARY = 'SECRETÁRIA'
}

export interface AuthState {
  user: { name: string; role: UserRole; crm?: string } | null;
  isAuthenticated: boolean;
}

export interface Diagnosis {
  code: string;
  system: 'CID-10' | 'CID-11' | 'DSM-V-TR';
  description: string;
}

// Fixed: Added Medication interface for prescriptions
export interface Medication {
  name: string;
  dosage: string;
  instructions: string;
}

// Fixed: Added Anamnese interface for clinical history
export interface Anamnese {
  mainComplaint: string;
  medications: string;
  education: string;
  laterality: 'Destro' | 'Canhoto' | 'Ambidestro' | string;
  clinicalHistory: string;
}

export interface Patient {
  id: string;
  name: string;
  birthDate: string;
  cpf: string;
  phone: string;
  email: string;
  address: string;
  history: string; 
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt?: string;
  triageStatus?: 'pending' | 'completed';
  tcleStatus?: 'unsigned' | 'pending' | 'signed_docusign' | 'signed_govbr';
  telemedTcleAccepted?: boolean;
  // Fixed: Added anamnese property to Patient
  anamnese?: Anamnese;
}

export interface ClinicalEvent {
  id: string;
  patientId: string;
  date: string;
  type: 'evolution' | 'test' | 'cbt' | 'telemed' | 'prescription';
  title: string;
  content: string;
  intensity?: number; // Humor ou Risco
  metadata?: any;
}

export interface Evolution extends ClinicalEvent {
  mood: number;
  risk: 'low' | 'medium' | 'high';
  tags?: string[];
  isLocked?: boolean; 
}

export interface Prescription {
  id: string;
  patientId: string;
  date: string;
  // Fixed: Typed medications array using Medication interface
  medications: Medication[];
  doctorName: string;
  crm: string;
  status: 'draft' | 'signed';
  vidaasAuthId?: string;
}

export interface FinancialTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  paymentMethod?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  type: 'consulta' | 'teste' | 'retorno';
  status: 'scheduled' | 'confirmed' | 'completed' | 'canceled';
  summary?: string;
}

export interface NeuroTest {
  id: string;
  patientId: string;
  testId: string;
  testName: string;
  date: string;
  rawScore: number;
  zScore?: number;
  percentile?: number;
  classification?: string;
  interpretation: string;
  subscores?: any;
  // Fixed: Added aiInsights for automated test analysis
  aiInsights?: string;
}

export interface CBTEntry {
  id: string;
  patientId: string;
  date: string;
  situation: string;
  automaticThought: string;
  emotion: string;
  intensity: number;
  behavior: string;
  cognitiveDistortions: string[];
  adaptiveResponse: string;
}

export interface WhatsAppConfig {
  apiKey: string;
  phoneId: string;
  wabaId: string;
  welcomeMessage: string;
  triageLink: string;
}

export interface TelemedConfig {
  valuePerBlock: number;
  currency: string;
  tcleText: string;
}
