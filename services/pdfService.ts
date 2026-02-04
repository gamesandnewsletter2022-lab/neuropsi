
import { jsPDF } from 'jspdf';
import { Patient, Prescription, NeuroTest } from '../types';
import { scoringService, NORMATIVE_DATA } from './normativeTables';

export const pdfService = {
  private_drawHeader(doc: jsPDF, title: string) {
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setFillColor(30, 58, 138); // Navy Blue
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 20, 25);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('NEUROPSIQ - PLATAFORMA INTEGRADA DE NEUROPSICOLOGIA', 20, 32);
  },

  private_drawPatientInfo(doc: jsPDF, patient: Patient, doctorName: string = 'Dr. Neuro Sênior', date?: string) {
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 55;
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('DADOS DO PACIENTE', 20, y);
    doc.line(20, y + 2, pageWidth - 20, y + 2);
    
    y += 10;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nome: ${patient.name}`, 20, y);
    doc.text(`CPF: ${patient.cpf || 'Não informado'}`, pageWidth - 80, y);
    y += 7;
    doc.text(`Nascimento: ${patient.birthDate || 'Não informado'}`, 20, y);
    doc.text(`Data: ${date || new Date().toLocaleDateString()}`, pageWidth - 80, y);
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.text(`Profissional Responsável: ${doctorName}`, 20, y);
    doc.setFont('helvetica', 'normal');
    
    return y + 15;
  },

  private_drawRadarChart(doc: jsPDF, x: number, y: number, size: number, data: { label: string, value: number }[]) {
    const centerX = x + size / 2;
    const centerY = y + size / 2;
    const radius = size * 0.4;
    const numAxes = data.length;
    const maxVal = 160; 
    const minVal = 40;

    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.1);
    for (let i = 1; i <= 5; i++) {
      const r = (radius / 5) * i;
      doc.circle(centerX, centerY, r, 'S');
    }

    doc.setDrawColor(150, 150, 150);
    const points: [number, number][] = [];
    data.forEach((d, i) => {
      const angle = (Math.PI * 2 / numAxes) * i - Math.PI / 2;
      const ax = centerX + Math.cos(angle) * radius;
      const ay = centerY + Math.sin(angle) * radius;
      doc.line(centerX, centerY, ax, ay);

      const valNorm = (d.value - minVal) / (maxVal - minVal);
      const vx = centerX + Math.cos(angle) * radius * valNorm;
      const vy = centerY + Math.sin(angle) * radius * valNorm;
      points.push([vx, vy]);

      doc.setFontSize(7);
      doc.setTextColor(100, 100, 100);
      const lx = centerX + Math.cos(angle) * (radius + 8);
      const ly = centerY + Math.sin(angle) * (radius + 8);
      doc.text(d.label, lx, ly, { align: 'center' });
    });

    doc.setDrawColor(30, 58, 138);
    doc.setFillColor(30, 58, 138);
    doc.setLineWidth(0.5);
    points.forEach((p, i) => {
      const next = points[(i + 1) % numAxes];
      doc.line(p[0], p[1], next[0], next[1]);
    });
    
    points.forEach(p => {
      doc.circle(p[0], p[1], 1, 'F');
    });
  },

  private_drawBarChart(doc: jsPDF, x: number, y: number, width: number, height: number, data: { label: string, value: number, color?: string }[]) {
    const numBars = data.length;
    const barWidth = (width / numBars) * 0.6;
    const spacing = (width / numBars) * 0.4;
    const maxVal = 19; // For scaled scores
    
    doc.setDrawColor(200, 200, 200);
    doc.line(x, y, x, y - height);
    doc.line(x, y, x + width, y);

    data.forEach((d, i) => {
      const barHeight = (d.value / maxVal) * height;
      const bx = x + spacing / 2 + i * (barWidth + spacing);
      const by = y - barHeight;
      
      doc.setFillColor(37, 99, 235); // Blue-600
      doc.rect(bx, by, barWidth, barHeight, 'F');
      
      doc.setFontSize(6);
      doc.setTextColor(100, 100, 100);
      doc.text(d.label, bx + barWidth / 2, y + 5, { align: 'center' });
      doc.text(d.value.toString(), bx + barWidth / 2, by - 2, { align: 'center' });
    });
  },

  private_drawLineChart(doc: jsPDF, x: number, y: number, width: number, height: number, data: { label: string, value: number }[]) {
    const maxVal = Math.max(...data.map(d => d.value), 10);
    const numPoints = data.length;
    const stepX = width / (numPoints - 1 || 1);
    
    doc.setDrawColor(200, 200, 200);
    doc.line(x, y, x, y - height);
    doc.line(x, y, x + width, y);

    const points: [number, number][] = [];
    data.forEach((d, i) => {
      const px = x + i * stepX;
      const py = y - (d.value / maxVal) * height;
      points.push([px, py]);
      
      doc.setFontSize(6);
      doc.setTextColor(100, 100, 100);
      doc.text(d.label, px, y + 5, { align: 'center' });
    });

    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.5);
    for (let i = 0; i < points.length - 1; i++) {
      doc.line(points[i][0], points[i][1], points[i+1][0], points[i+1][1]);
    }

    doc.setFillColor(30, 58, 138);
    points.forEach(p => doc.circle(p[0], p[1], 1, 'F'));
  },

  generatePrescription(patient: Patient, presc: Prescription) {
    const doc = new jsPDF();
    this.private_drawHeader(doc, 'PRESCRIÇÃO DIGITAL');
    let currentY = this.private_drawPatientInfo(doc, patient, presc.doctorName, new Date(presc.date).toLocaleDateString());

    doc.setFont('helvetica', 'bold');
    doc.text('MEDICAÇÃO E ORIENTAÇÕES', 20, currentY);
    currentY += 10;

    presc.medications.forEach((med, index) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${index + 1}. ${med.name.toUpperCase()} - ${med.dosage}`, 20, currentY);
      currentY += 6;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(75, 85, 99);
      const splitText = doc.splitTextToSize(`Posologia: ${med.instructions}`, 170);
      doc.text(splitText, 25, currentY);
      currentY += (splitText.length * 5) + 10;
      doc.setTextColor(0, 0, 0);
      if (currentY > 250) { doc.addPage(); currentY = 20; }
    });

    this.drawFooter(doc, `ID VIDAAS: ${presc.vidaasAuthId}`);
    doc.save(`Prescricao_${patient.name.replace(/\s/g, '_')}.pdf`);
  },

  generateDischargeReport(patient: Patient, reportText: string, doctorName: string = 'Dr. Neuro Sênior') {
    const doc = new jsPDF();
    this.private_drawHeader(doc, 'RELATÓRIO DE ALTA CLÍNICA');
    let currentY = this.private_drawPatientInfo(doc, patient, doctorName);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('SÍNTESE FINAL E ENCERRAMENTO DE CASO', 20, currentY);
    currentY += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const splitText = doc.splitTextToSize(reportText, 170);
    
    splitText.forEach((line: string) => {
      if (currentY > 280) {
        this.drawFooter(doc, `Relatório de Alta - ${patient.name}`);
        doc.addPage();
        currentY = 20;
      }
      doc.text(line, 20, currentY);
      currentY += 6;
    });

    this.drawFooter(doc, `Documento assinado digitalmente por ${doctorName} em conformidade com as normas vigentes.`);
    doc.save(`Relatorio_Alta_${patient.name.replace(/\s/g, '_')}.pdf`);
  },

  generateFullNeuroReport(patient: Patient, reportText: string, doctorName: string = 'Dr. Neuro Sênior') {
    const doc = new jsPDF();
    this.private_drawHeader(doc, 'LAUDO NEUROPSICOLÓGICO CONSOLIDADO');
    let currentY = this.private_drawPatientInfo(doc, patient, doctorName);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('ANÁLISE E PARECER TÉCNICO INTEGRADO', 20, currentY);
    currentY += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const splitText = doc.splitTextToSize(reportText, 170);
    
    splitText.forEach((line: string) => {
      if (currentY > 280) {
        this.drawFooter(doc, `Documento assinado digitalmente por ${doctorName}`);
        doc.addPage();
        currentY = 20;
      }
      doc.text(line, 20, currentY);
      currentY += 6;
    });

    this.drawFooter(doc, `Documento assinado digitalmente por ${doctorName} via NeuroIA Hub`);
    doc.save(`Laudo_Consolidado_${patient.name.replace(/\s/g, '_')}.pdf`);
  },

  generateTestReport(patient: Patient, test: NeuroTest, doctorName: string = 'Dr. Neuro Sênior') {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    this.private_drawHeader(doc, 'RELATÓRIO DE AVALIAÇÃO NEUROPSICOLÓGICA');
    let currentY = this.private_drawPatientInfo(doc, patient, doctorName, new Date(test.date).toLocaleDateString());

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`TESTE APLICADO: ${test.testName}`, 20, currentY);
    currentY += 10;

    // Table Header
    doc.setFillColor(243, 244, 246);
    doc.rect(20, currentY, pageWidth - 40, 10, 'F');
    doc.setFontSize(9);
    doc.text('Indicador / Subteste', 25, currentY + 7);
    doc.text('Bruto', pageWidth - 100, currentY + 7);
    doc.text('Escore T / Z', pageWidth - 80, currentY + 7);
    doc.text('Percentil', pageWidth - 55, currentY + 7);
    doc.text('Classificação', pageWidth - 35, currentY + 7, { align: 'right' });
    currentY += 15;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);

    if (test.testId === 'WAIS-IV') {
      const indices = ['ICV', 'IRP', 'IMO', 'IVP'];
      const barData: any[] = [];
      indices.forEach(idx => {
        const val = test.subscores?.[idx] || 0;
        const z = (val - 100) / 15;
        const t = Math.round(50 + (z * 10));
        
        doc.text(idx, 25, currentY);
        doc.text('-', pageWidth - 100, currentY);
        doc.text(`T=${t} / Z=${z.toFixed(1)}`, pageWidth - 80, currentY);
        doc.text(`${scoringService.calculatePercentile(z)}%`, pageWidth - 55, currentY);
        doc.text(scoringService.getClassification(val, 'iq'), pageWidth - 25, currentY, { align: 'right' });
        currentY += 8;
        barData.push({ label: idx, value: val / 10 }); // Normalize to scaled score range for bar drawing
      });
      
      doc.setFont('helvetica', 'bold');
      doc.text('QI TOTAL (FSIQ)', 25, currentY);
      doc.text(test.rawScore.toString(), pageWidth - 100, currentY);
      doc.text('-', pageWidth - 80, currentY);
      doc.text(`${test.percentile}%`, pageWidth - 55, currentY);
      doc.text(test.classification || '-', pageWidth - 25, currentY, { align: 'right' });
      
      // Charts for WAIS
      currentY += 20;
      doc.text('PERFIL COGNITIVO (RADAR)', pageWidth / 4, currentY, { align: 'center' });
      doc.text('PONTUAÇÕES ESCALONADAS (BARRAS)', (3 * pageWidth) / 4, currentY, { align: 'center' });
      
      const radarData = indices.map(idx => ({ label: idx, value: test.subscores?.[idx] || 100 }));
      this.private_drawRadarChart(doc, 20, currentY + 5, 80, radarData);
      
      const subtestScores = Object.entries(test.subscores || {})
        .filter(([k]) => !indices.includes(k))
        .map(([k, v]) => ({ label: k.substring(0, 4), value: Number(v) }));
      
      if (subtestScores.length > 0) {
        this.private_drawBarChart(doc, pageWidth / 2 + 10, currentY + 65, 80, 60, subtestScores);
      }
      currentY += 100;

    } else if (test.testId === 'RAVLT') {
      const trials = ['A1', 'A2', 'A3', 'A4', 'A5'];
      const chartData: any[] = [];
      trials.forEach(t => {
        const sub = test.subscores?.[t];
        const val = sub?.raw || 0;
        const z = sub?.z || 0;
        const p = sub?.p || 0;
        
        doc.text(`Ensaio ${t}`, 25, currentY);
        doc.text(val.toString(), pageWidth - 100, currentY);
        doc.text(`Z=${z}`, pageWidth - 80, currentY);
        doc.text(`${p}%`, pageWidth - 55, currentY);
        doc.text(sub?.class || '-', pageWidth - 25, currentY, { align: 'right' });
        currentY += 8;
        chartData.push({ label: t, value: val });
      });

      // Line Chart for Learning Curve
      currentY += 20;
      doc.setFont('helvetica', 'bold');
      doc.text('CURVA DE APRENDIZAGEM MEMÓRIA EPISÓDICA', pageWidth / 2, currentY, { align: 'center' });
      this.private_drawLineChart(doc, 40, currentY + 40, pageWidth - 80, 30, chartData);
      currentY += 55;

    } else {
      // Standard generic layout for Stroop, TMT, BDI-II, etc.
      const subtests = Object.keys(test.subscores || {});
      subtests.forEach(sub => {
        const entry = test.subscores[sub];
        const val = typeof entry === 'object' ? entry.raw : entry;
        const z = typeof entry === 'object' ? entry.z : (test.zScore || 0);
        const p = typeof entry === 'object' ? entry.p : (test.percentile || 0);
        const cl = typeof entry === 'object' ? entry.class : (test.classification || '-');
        const t = Math.round(50 + (z * 10));

        doc.text(sub, 25, currentY);
        doc.text(val.toString(), pageWidth - 100, currentY);
        doc.text(`T=${t} / Z=${z}`, pageWidth - 80, currentY);
        doc.text(`${p}%`, pageWidth - 55, currentY);
        doc.text(cl, pageWidth - 25, currentY, { align: 'right' });
        currentY += 8;
      });
      
      doc.setFont('helvetica', 'bold');
      doc.text('RESULTADO CONSOLIDADO', 25, currentY);
      doc.text(test.rawScore.toString(), pageWidth - 100, currentY);
      doc.text(`Z=${test.zScore}`, pageWidth - 80, currentY);
      doc.text(`${test.percentile}%`, pageWidth - 55, currentY);
      doc.text(test.classification || '-', pageWidth - 25, currentY, { align: 'right' });
      currentY += 12;
    }

    if (currentY > 230) { doc.addPage(); currentY = 50; }

    doc.setFont('helvetica', 'bold');
    doc.text('INTERPRETAÇÃO TÉCNICA E ACHADOS CLÍNICOS', 20, currentY);
    currentY += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const splitInterp = doc.splitTextToSize(test.interpretation || 'Não fornecida.', 170);
    doc.text(splitInterp, 20, currentY);
    currentY += (splitInterp.length * 5) + 15;

    if (test.aiInsights) {
      if (currentY > 240) { doc.addPage(); currentY = 50; }
      doc.setTextColor(30, 58, 138);
      doc.setFont('helvetica', 'bold');
      doc.text('PARECER INTEGRATIVO IA (GEMINI 3 PRO)', 20, currentY);
      currentY += 8;
      doc.setTextColor(0,0,0);
      doc.setFont('helvetica', 'normal');
      const splitAi = doc.splitTextToSize(test.aiInsights, 170);
      doc.text(splitAi, 20, currentY);
      currentY += (splitAi.length * 5) + 15;
    }

    // Diagnostics / Hypotheses section
    if (currentY > 250) { doc.addPage(); currentY = 50; }
    doc.setFont('helvetica', 'bold');
    doc.text('HIPÓTESES DIAGNÓSTICAS E RECOMENDAÇÕES (DIRETRIZES DSM-5 / CID-11)', 20, currentY);
    currentY += 8;
    doc.setFont('helvetica', 'normal');
    const recommendations = "Com base nos escores apresentados, recomenda-se correlação com história clínica para descartar ou confirmar quadros de acordo com os critérios do DSM-5 e CID-11. Recomenda-se acompanhamento multidisciplinar e reabilitação cognitiva focada nos domínios de menor desempenho.";
    const splitRec = doc.splitTextToSize(recommendations, 170);
    doc.text(splitRec, 20, currentY);

    this.drawFooter(doc, `Relatório assinado digitalmente por ${doctorName} via NeuroPsiq Hub`);
    doc.save(`Relatorio_Neuro_${test.testId}_${patient.name.replace(/\s/g, '_')}.pdf`);
  },

  drawFooter(doc: jsPDF, text: string) {
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(text, pageWidth / 2, 285, { align: 'center' });
    doc.text(`NeuroPsiq v1.0 - Protocolo Seguro ICP-Brasil - Página ${doc.internal.getNumberOfPages()}`, pageWidth / 2, 290, { align: 'center' });
  }
};
