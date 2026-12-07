import { Component, Inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogModule,
  MatDialogRef,
  MatDialogTitle
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Project, ProjectPayload } from 'app/services/projects/projects.model';
import { ProjectsService } from 'app/services/projects/projects.service';

@Component({
  selector: 'app-modal-project-form',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogActions,
    MatDialogClose,
    MatDialogTitle,
    MatDialogContent
  ],
  templateUrl: './modal-project-form.component.html',
  styleUrl: './modal-project-form.component.scss'
})
export class ModalProjectFormComponent {

  formProject: FormGroup;
  isEditMode: boolean;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { project?: Project } | null,
    private readonly _formBuilder: FormBuilder,
    private readonly _projectsService: ProjectsService,
    private readonly _snackBar: MatSnackBar,
    private readonly dialogRef: MatDialogRef<ModalProjectFormComponent>
  ) {
    this.isEditMode = Boolean(this.data?.project);
    this.formProject = this._formBuilder.group({
      nombre: [
        this.data?.project?.nombre ?? '',
        [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]
      ],
      descripcion: [
        this.data?.project?.descripcion ?? '',
        [Validators.maxLength(255)]
      ]
    });
  }

  onSubmit(): void {
    if (this.formProject.invalid) {
      this.formProject.markAllAsTouched();
      return;
    }

    const payload: ProjectPayload = {
      nombre: (this.formProject.get('nombre')?.value ?? '').trim(),
      descripcion: this.normalizeDescription(this.formProject.get('descripcion')?.value)
    };

    const request$ = this.isEditMode && this.data?.project
      ? this._projectsService.updateProject(this.data.project.id, payload)
      : this._projectsService.createProject(payload);

    request$.subscribe({
      next: (response) => {
        this._snackBar.open(response.message, 'Cerrar', { duration: 5000 });
        this.dialogRef.close(true);
      },
      error: () => {
        // El mensaje de error lo muestra el ErrorInterceptor.
      }
    });
  }

  private normalizeDescription(value: string | null | undefined): string | null {
    const description = (value ?? '').trim();

    return description ? description : null;
  }
}
