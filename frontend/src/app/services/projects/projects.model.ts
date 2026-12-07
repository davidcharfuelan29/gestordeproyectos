/**
 * Modelos basados en las respuestas reales de:
 * GET /api/v1/projects
 * GET /api/v1/project/:id
 */
export interface ProjectAdministrator {
  id: number;
  nombre: string;
  email: string;
}

export interface ProjectUser {
  id: number;
  nombre: string;
  email: string;
  rol_id: number;
}

export interface Project {
  id: number;
  nombre: string;
  descripcion: string | null;
  fecha_creacion: string | null;
  administrador_id: number;
  administrador?: ProjectAdministrator;
  usuarios_asignados?: number;
  usuarios?: ProjectUser[];
}

export interface ProjectsResponse {
  message: string;
  projects: Project[];
}

export interface ProjectPayload {
  nombre: string;
  descripcion: string | null;
}

export interface ProjectResponse {
  message: string;
  project: Project;
}

export interface ProjectAssignmentResponse {
  message: string;
  assignment: {
    id: number;
    usuario_id: number;
    proyecto_id: number;
  };
}

export interface ProjectUserRemovalResponse {
  message: string;
  result: {
    mensaje: string;
  };
}

export interface ProjectDeletionResponse {
  message: string;
  result: {
    mensaje: string;
  };
}
