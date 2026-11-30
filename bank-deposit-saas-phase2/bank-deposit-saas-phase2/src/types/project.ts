export type ProjectStatus = "active" | "closed";

export interface Project {
  id: string;
  name: string;
  description: string;
  startDate: string | null;
  endDate: string | null;
  targetAmount: number;
  status: ProjectStatus;
  createdBy: string;
  createdAt: Date | null;
}

export interface ProjectInput {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  targetAmount: number;
}

export interface Participant {
  id: string;
  name: string;
  studentId: string;
  expectedAmount: number;
  createdAt: Date | null;
}

export interface ParticipantInput {
  name: string;
  studentId: string;
  expectedAmount: number;
}
