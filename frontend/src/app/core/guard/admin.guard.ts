import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { AuthService } from '@core';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class AdminGuard implements CanActivate {

    constructor(private readonly _authService: AuthService, private readonly _router: Router) {}

    canActivate(
        next: ActivatedRouteSnapshot,
        state: RouterStateSnapshot): Observable<boolean> | Promise<boolean> | boolean {
        // Primero validamos que haya una sesión vigente.
        if (!this._authService.isAuthenticated()) {
            this._authService.logout();
            return false;
        }

        const userSession = this._authService.getAuthFromSessionStorage();

        if (userSession && userSession.rol_id === 1) {
            return true;
        }

        // Sesión válida pero sin rol de administrador.
        this._router.navigate(['/authentication/page404']);
        return false;
    }
}
