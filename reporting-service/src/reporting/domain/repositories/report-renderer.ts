import { ProjectReport } from '../services/project-report-builder';

/** Output port that turns the consolidated report into a document (US08). */
export abstract class ReportRenderer {
  abstract render(report: ProjectReport): Promise<Buffer>;
}
