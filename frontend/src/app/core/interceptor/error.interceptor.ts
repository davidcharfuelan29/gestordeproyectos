import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../service/auth.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private readonly authenticationService: AuthService,
    private readonly snackBar: MatSnackBar
  ) {}

  intercept(
    request: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // El login maneja sus propios errores en el formulario.
        if (this.isLoginRequest(request.url)) {
          return throwError(() => error);
        }

        if (error.status === 401) {
          // Token ausente: se limpia la sesión y se vuelve al login.
          this.handleInvalidSession();
        } else if (error.status === 403) {
          // El backend usa 403 para token inválido/expirado y para falta de rol.
          if (this.isInvalidTokenResponse(error)) {
            this.handleInvalidSession();
          } else {
            // Sin permisos: no se cierra la sesión.
            this.showMessage('No tienes permisos para realizar esta acción.');
          }
        } else {
          this.showMessage(this.getFriendlyMessage(error));
        }

        // Se conserva el error original para que los componentes sigan funcionando.
        return throwError(() => error);
      })
    );
  }

  private isLoginRequest(url: string): boolean {
    return url.includes('/auth/login');
  }

  private isInvalidTokenResponse(error: HttpErrorResponse): boolean {
    return error.error?.message === 'Token inválido';
  }

  private handleInvalidSession(): void {
    // Evita mensajes repetidos si varias peticiones fallan a la vez.
    if (this.authenticationService.getToken()) {
      this.showMessage('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }
    this.authenticationService.logout();
  }

  private getFriendlyMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.';
    }

    switch (error.status) {
      case 400:
      case 422:
        return 'Los datos enviados no son válidos. Revisa la información e inténtalo de nuevo.';
      case 404:
        return 'El recurso solicitado no existe.';
      case 409:
        return 'El registro ya existe.';
      default:
        if (error.status >= 500) {
          return 'Ocurrió un error en el servidor. Inténtalo de nuevo más tarde.';
        }
        return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    }
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, 'Cerrar', { duration: 5000 });
  }
}
