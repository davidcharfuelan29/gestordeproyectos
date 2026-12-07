import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, Inject, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogModule,
  MatDialogTitle
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Project, ProjectUser } from 'app/services/projects/projects.model';
import { ProjectsService } from 'app/services/projects/projects.service';
import { UsersService } from 'app/services/users/users.service';
import { finalize } from 'rxjs/operators';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-modal-project-detail',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatDialogActions,
    MatDialogClose,
    MatDialogTitle,
    MatDialogContent,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    MatTooltipModule
  ],
  templateUrl: './modal-project-detail.component.html',
  styleUrl: './modal-project-detail.component.scss'
})
export class ModalProjectDetailComponent implements OnInit {

  project?: Project;
  isLoading = false;
  errorMessage = '';

  displayedColumns: string[] = ['nombre', 'email', 'rol', 'action'];
  dataSource = new MatTableDataSource<ProjectUser>([]);

  userControl = new FormControl<number | null>(null);
  availableUsers: ProjectUser[] = [];
  isLoadingUsers = false;
  isAssigning = false;
  removingUserId: number | null = null;

  private allUsers: ProjectUser[] = [];
  private detailRequestInFlight = false;
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { projectId: number },
    private readonly _projectsService: ProjectsService,
    private readonly _usersService: UsersService,
    private readonly _snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.getProjectDetail();
    this.loadUsers();
  }

  getProjectDetail(): void {
    if (this.detailRequestInFlight) {
      return;
    }

    this.detailRequestInFlight = true;
    this.isLoading = true;
    this.errorMessage = '';

    this._projectsService.getProjectById(this.data.projectId).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.detailRequestInFlight = false;
        this.isLoading = false;
      })
    ).subscribe({
      next: (response) => {
        const project = response?.project;

        if (!project) {
          this.errorMessage = 'El proyecto no existe o no está disponible.';
          return;
        }

        this.project = project;
        this.dataSource.data = Array.isArray(project.usuarios) ? project.usuarios : [];
        this.updateAvailableUsers();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = this.getDetailErrorMessage(error);
        // El mensaje técnico del error lo muestra el ErrorInterceptor.
      }
    });
  }

  loadUsers(): void {
    this.isLoadingUsers = true;

    this._usersService.getAllUsers().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.isLoadingUsers = false;
      })
    ).subscribe({
      next: (response) => {
        this.allUsers = Array.isArray(response?.users) ? response.users : [];
        this.updateAvailableUsers();
      },
      error: () => {
        this.allUsers = [];
        this.availableUsers = [];
        // El mensaje técnico del error lo muestra el ErrorInterceptor.
      }
    });
  }

  assignUser(): void {
    const userId = this.userControl.value;

    if (!userId || !this.project || this.isAssigning) {
      return;
    }

    this.isAssigning = true;

    this._projectsService.assignUser(this.project.id, userId).subscribe({
      next: (response) => {
        this._snackBar.open(response.message, 'Cerrar', { duration: 5000 });
        this.userControl.reset();
        this.isAssigning = false;
        this.getProjectDetail();
      },
      error: () => {
        this.isAssigning = false;
        // El mensaje de error lo muestra el ErrorInterceptor.
      }
    });
  }

  removeUser(user: ProjectUser): void {
    if (!this.project || this.removingUserId !== null) {
      return;
    }

    const projectId = this.project.id;

    Swal.fire({
      title: '¿Retirar usuario del proyecto?',
      text: 'El usuario dejará de estar asignado a este proyecto, pero su cuenta continuará existiendo.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Retirar usuario',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d'
    }).then(result => {
      if (!result.isConfirmed) {
        return;
      }

      this.removingUserId = user.id;

      this._projectsService.removeAssignedUser(projectId, user.id).subscribe({
        next: (response) => {
          this._snackBar.open(response.message, 'Cerrar', { duration: 5000 });
          this.removingUserId = null;
          this.getProjectDetail();
        },
        error: () => {
          this.removingUserId = null;
          // El mensaje de error lo muestra el ErrorInterceptor.
        }
      });
    });
  }

  getRoleName(rol_id: number): string {
    switch (rol_id) {
      case 1:
        return 'Administrador';
      case 2:
        return 'Usuario';
      default:
        return 'Desconocido';
    }
  }

  formatProjectDate(value: string | null | undefined): string {
    if (!value) {
      return '—';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '—';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');

    return `${day}/${month}/${date.getFullYear()}`;
  }

  private getDetailErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 404) {
      return 'El proyecto no existe o fue eliminado.';
    }

    if (error.status === 403) {
      return 'No tienes permisos para consultar este proyecto.';
    }

    if (error.status === 401) {
      return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
    }

    return 'No se pudo cargar el detalle del proyecto. Inténtalo de nuevo más tarde.';
  }

  private updateAvailableUsers(): void {
    const assignedUsers = Array.isArray(this.project?.usuarios)
      ? this.project.usuarios
      : [];
    const assignedIds = new Set(
      assignedUsers.map(user => Number(user.id))
    );

    this.availableUsers = this.allUsers.filter(
      user => !assignedIds.has(Number(user.id))
    );

    const selectedId = this.userControl.value;
    if (selectedId && !this.availableUsers.some(user => Number(user.id) === Number(selectedId))) {
      this.userControl.reset();
    }
  }
}
