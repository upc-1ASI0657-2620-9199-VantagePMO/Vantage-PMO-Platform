import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { ReportRenderer } from '../../domain/repositories/report-renderer';
import { ProjectReport } from '../../domain/services/project-report-builder';

const COLORS: Record<string, string> = { GREEN: '#16a34a', AMBER: '#d97706', RED: '#dc2626' };
const LABEL: Record<string, string> = { GREEN: 'Verde', AMBER: 'Ámbar', RED: 'Rojo' };

/** PDF adapter of the ReportRenderer port (US08), built with PDFKit. */
@Injectable()
export class PdfKitReportRenderer extends ReportRenderer {
  render(r: ProjectReport): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Reporte ${r.project.name}`, Author: 'Vantage PMO' } });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // header
      doc.rect(0, 0, doc.page.width, 80).fill('#1e3a8a');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(18).text('Vantage PMO - Reporte ejecutivo', 50, 25);
      doc.font('Helvetica').fontSize(10).text(`Corte al ${r.asOf}  ·  generado ${r.generatedAt.substring(0, 16).replace('T', ' ')} UTC`, 50, 50);
      doc.fillColor('#0f172a').moveDown(3);

      const p = r.project;
      doc.font('Helvetica-Bold').fontSize(16).text(p.name, 50, 100);
      doc.font('Helvetica').fontSize(10).fillColor('#475569')
        .text(`Cliente: ${p.client}   ·   Estado: ${p.status}   ·   ${p.startDate} a ${p.endDate}`)
        .text(`Presupuesto: ${p.budget !== null ? `${p.currency ?? ''} ${p.budget.toLocaleString('es-PE')}` : 'no informado'}`);

      // health traffic light + progress bar
      const y = 160;
      doc.circle(62, y + 12, 12).fill(COLORS[r.health.health]);
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(12).text(`Salud: ${LABEL[r.health.health]}`, 85, y + 5);
      doc.font('Helvetica').fontSize(9).fillColor('#475569').text(r.health.reason, 85, y + 20);
      doc.fillColor('#0f172a').fontSize(10).text(`Avance: ${r.health.progress}%`, 330, y + 2);
      doc.rect(330, y + 17, 210, 10).fill('#e2e8f0');
      doc.rect(330, y + 17, (210 * r.health.progress) / 100, 10).fill('#2563eb');
      doc.fillColor('#0f172a');
      doc.y = y + 45;

      this.section(doc, 'Tareas');
      this.line(doc, `Total ${r.health.totalTasks}  ·  Por hacer ${r.tasksByStatus.TODO ?? 0}  ·  En curso ${r.tasksByStatus.IN_PROGRESS ?? 0}  ·  Terminadas ${r.tasksByStatus.DONE ?? 0}  ·  Vencidas ${r.health.overdueTasks} (${r.health.overduePercentage}%)`);

      this.section(doc, 'Hitos');
      if (r.milestones.length === 0) this.line(doc, 'Sin hitos registrados.');
      this.table(doc, ['Hito', 'Fecha', 'Estado'], [260, 100, 135], r.milestones.map((m) => [m.name, m.dueDate, m.overdue ? `${m.status} (vencido)` : m.status]));

      this.section(doc, 'Tareas que requieren seguimiento');
      if (r.criticalTasks.length === 0) this.line(doc, 'No hay tareas vencidas ni por vencer en los próximos 3 días.');
      this.table(doc, ['Tarea', 'Prioridad', 'Fecha', 'Situación'], [235, 70, 80, 110],
        r.criticalTasks.map((t) => [t.title, t.priority, t.dueDate, t.situation === 'OVERDUE' ? `Vencida (${-t.daysLeft} d)` : `Vence en ${t.daysLeft} d`]));

      this.section(doc, 'Riesgos principales');
      this.line(doc, `Abiertos ${r.risks.open}  ·  Críticos ${r.risks.critical}  ·  Exposición total ${r.risks.exposure}`);
      this.table(doc, ['Riesgo', 'Score', 'Nivel', 'Estado'], [235, 60, 90, 110], r.risks.top.map((k) => [k.title, String(k.score), k.level, k.status]));

      this.section(doc, 'Desempeño del equipo');
      if (r.team.length === 0) this.line(doc, 'Aún no hay tareas asignadas.');
      this.table(doc, ['Miembro', 'Asignadas', 'Terminadas', 'A tiempo', 'Vencidas'], [195, 75, 75, 75, 75],
        r.team.map((m) => [m.fullName, String(m.assignedTasks), `${m.completedTasks} (${m.completionRate}%)`, m.completedTasks === 0 ? '-' : `${m.onTimeRate}%`, String(m.overdueTasks)]));

      doc.end();
    });
  }

  private section(doc: PDFKit.PDFDocument, title: string): void {
    doc.moveDown(0.8).font('Helvetica-Bold').fontSize(12).fillColor('#1e3a8a').text(title, 50);
    doc.moveTo(50, doc.y + 2).lineTo(545, doc.y + 2).strokeColor('#cbd5e1').stroke();
    doc.moveDown(0.4).fillColor('#0f172a');
  }

  private line(doc: PDFKit.PDFDocument, text: string): void {
    doc.font('Helvetica').fontSize(9.5).fillColor('#0f172a').text(text, 50);
  }

  private table(doc: PDFKit.PDFDocument, header: string[], widths: number[], rows: string[][]): void {
    if (rows.length === 0) return;
    const draw = (cells: string[], bold: boolean) => {
      if (doc.y > doc.page.height - 80) doc.addPage();
      const y = doc.y;
      let x = 50;
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9);
      cells.forEach((c, i) => { doc.text(c, x + 3, y + 3, { width: widths[i] - 6, ellipsis: true, height: 12 }); x += widths[i]; });
      doc.y = y + 16;
      doc.moveTo(50, doc.y - 1).lineTo(50 + widths.reduce((a, b) => a + b, 0), doc.y - 1).strokeColor('#e2e8f0').stroke();
    };
    draw(header, true);
    rows.forEach((r) => draw(r, false));
    doc.x = 50;
  }
}
