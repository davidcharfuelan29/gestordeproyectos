import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { URL_SERVICIOS } from '@core/models/config';
import { Observable } from 'rxjs';
import { ProjectAssignmentResponse, ProjectDeletionResponse, ProjectPayload, ProjectResponse, ProjectUserRemovalResponse, ProjectsResponse } from './projects.model';

@Injectable({
  providedIn: 'root'
})
export class ProjectsService {

  urlBaseServices: string = URL_SERVICIOS;

  constructor(private readonly http: HttpClient) { }

  getAllProjects(): Observable<ProjectsResponse> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects`;
    return this.http.get<ProjectsResponse>(endpoint);
  }

  createProject(payload: ProjectPayload): Observable<ProjectResponse> {
    const endpoint = `${this.urlBaseServices}/api/v1/project/create`;
    return this.http.post<ProjectResponse>(endpoint, payload);
  }

  updateProject(id: number, payload: ProjectPayload): Observable<ProjectResponse> {
    const endpoint = `${this.urlBaseServices}/api/v1/project/update/${id}`;
    return this.http.put<ProjectResponse>(endpoint, payload);
  }

  getProjectById(id: number): Observable<ProjectResponse> {
    const endpoint = `${this.urlBaseServices}/api/v1/project/${id}`;
    return this.http.get<ProjectResponse>(endpoint);
  }

  assignUser(projectId: number, userId: number): Observable<ProjectAssignmentResponse> {
    const endpoint = `${this.urlBaseServices}/api/v1/project/${projectId}/users`;
    return this.http.post<ProjectAssignmentResponse>(endpoint, { usuario_id: userId });
  }

  removeAssignedUser(projectId: number, userId: number): Observable<ProjectUserRemovalResponse> {
    const endpoint = `${this.urlBaseServices}/api/v1/project/${projectId}/users/${userId}`;
    return this.http.delete<ProjectUserRemovalResponse>(endpoint);
  }

  deleteProject(id: number): Observable<ProjectDeletionResponse> {
    const endpoint = `${this.urlBaseServices}/api/v1/project/delete/${id}`;
    return this.http.delete<ProjectDeletionResponse>(endpoint);
  }
}
