import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ModalProjectFormComponent } from 'app/pages/modal-project-form/modal-project-form.component';
import { ModalProjectDetailComponent } from 'app/pages/modal-project-detail/modal-project-detail.component';
import { Project, ProjectsResponse } from 'app/services/projects/projects.model';
import { ProjectsService } from 'app/services/projects/projects.service';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-projects',
  imports: [
    BreadcrumbComponent,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatIconModule,
    MatPaginatorModule,
    MatButtonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    DatePipe
  ],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit {

  displayedColumns: string[] = [
    'nombre',
    'descripcion',
    'fecha_creacion',
    'usuarios_asignados',
    'administrador',
    'action'
  ];

  breadscrums = [
    {
      title: 'Gestión de proyectos',
      items: [],
      active: 'Datos básicos',
    },
  ];

  // table
  dataSource = new MatTableDataSource<Project>([]);
  @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;

  // search
  searchControl = new FormControl('', { nonNullable: true });
  projectsList: Project[] = [];

  isLoading = false;
  deletingProjectId: number | null = null;

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly projectsService: ProjectsService,
    private readonly snackBar: MatSnackBar,
    private readonly dialog: MatDialog
  ) {
    this.dataSource.filterPredicate = (project, filter) => {
      if (!filter) {
        return true;
      }

      const search = filter.toLowerCase();
      const description = (project.descripcion ?? '').toLowerCase();

      return project.nombre.toLowerCase().includes(search)
        || description.includes(search)
        || this.getAdministratorLabel(project).toLowerCase().includes(search);
    };
  }

  ngOnInit(): void {
    this.getAllProjects();
    this.handleSearchChange();
  }

  private handleSearchChange(): void {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((value: string) => {
      this.applyFilter(value);
    });
  }

  getAllProjects(resetPage = true): void {
    this.isLoading = true;
    this.projectsService.getAllProjects().subscribe({
      next: (response: ProjectsResponse) => {
        this.projectsList = response.projects ?? [];
        this.dataSource.data = this.projectsList;
        this.dataSource.paginator = this.paginator;
        this.applyFilter(this.searchControl.value, resetPage);
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        // El mensaje de error lo muestra el ErrorInterceptor.
      }
    });
  }

  applyFilter(value: string, resetPage = true): void {
    this.dataSource.filter = value.trim().toLowerCase();

    if (this.dataSource.paginator) {
      if (resetPage) {
        this.dataSource.paginator.firstPage();
        return;
      }

      // Al eliminar el último elemento de una página, evita quedar en una página vacía.
      const pageSize = this.dataSource.paginator.pageSize || 1;
      const lastPageIndex = Math.max(
        0,
        Math.ceil(this.dataSource.filteredData.length / pageSize) - 1
      );

      if (this.dataSource.paginator.pageIndex > lastPageIndex) {
        this.dataSource.paginator.pageIndex = lastPageIndex;
      }
    }
  }

  getAdministratorLabel(project: Project): string {
    return project.administrador?.nombre
      || project.administrador?.email
      || 'Administrador no disponible';
  }

  openCreateProject(): void {
    this.openProjectForm();
  }

  openProjectDetail(project: Project): void {
    this.dialog.open(ModalProjectDetailComponent, {
      minWidth: '300px',
      maxWidth: '1000px',
      width: '840px',
      disableClose: true,
      data: { projectId: project.id }
    });
  }

  openEditProject(project: Project): void {
    this.openProjectForm(project);
  }

  private openProjectForm(project?: Project): void {
    const dialogRef = this.dialog.open(ModalProjectFormComponent, {
      minWidth: '300px',
      maxWidth: '1000px',
      width: '840px',
      disableClose: true,
      data: { project }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.getAllProjects();
      }
    });
  }

  deleteProject(project: Project): void {
    if (this.deletingProjectId !== null) {
      return;
    }

    Swal.fire({
      title: '¿Eliminar proyecto?',
      text: 'Esta acción eliminará el proyecto y sus asociaciones. No se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d'
    }).then(result => {
      if (!result.isConfirmed) {
        return;
      }

      this.deletingProjectId = project.id;

      this.projectsService.deleteProject(project.id).subscribe({
        next: (response) => {
          this.snackBar.open(response.message, 'Cerrar', { duration: 5000 });
          this.deletingProjectId = null;
          this.getAllProjects(false);
        },
        error: () => {
          this.deletingProjectId = null;
          // El mensaje de error lo muestra el ErrorInterceptor.
        }
      });
    });
  }
}
