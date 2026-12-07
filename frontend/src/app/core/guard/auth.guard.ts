import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

import { AuthService } from '../service/auth.service';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard {
  constructor(private readonly authService: AuthService) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    // Solo permite el acceso si existe un token válido y no expirado.
    if (this.authService.isAuthenticated()) {
      return true;
    }

    // Sin sesión válida: limpia los datos y redirige al login.
    this.authService.logout();
    return false;
  }
}
