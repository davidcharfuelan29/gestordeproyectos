import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { Router } from '@angular/router';
import * as jwt from "jwt-decode";
import { URL_SERVICIOS } from '@core/models/config';

@Injectable({
  providedIn: 'root',
})
export class AuthService {

  urlBaseServices: string = URL_SERVICIOS;

  // Clave única usada para guardar el JWT en la sesión del navegador.
  private readonly TOKEN_KEY = 'accessToken';

  // get currentUserValue(): string {
  //   return this.currentUserSubject.value;
  // }

  // set currentUserValue(user: string) {
  //   this.currentUserSubject.next(user.username);
  // }

  public get currentUserValue() {
    return this.currentUserSubject.value;
  }

  private readonly currentUserSubject: BehaviorSubject<any>;
  public currentUser: Observable<any>;

  // constructor(
  //   private readonly router: Router,
  //   private readonly http: HttpClient,
  // ) {
  //   this.isLoadingSubject = new BehaviorSubject<boolean>(false);
  //   this.currentUserSubject = new BehaviorSubject<User>({ id: 0, username: '', password: '', firstName: '', lastName: '', token: '' });
  //   this.currentUser$ = this.currentUserSubject.asObservable();
  //   this.isLoading$ = this.isLoadingSubject.asObservable();
  // }

  constructor(private readonly http: HttpClient, private readonly router: Router) {
    this.currentUserSubject = new BehaviorSubject<any>(
      JSON.parse(sessionStorage.getItem('currentUser') || '{}')
    );
    this.currentUser = this.currentUserSubject.asObservable();
  }

  isAuthenticated(): boolean {
    const accessToken = this.getToken();
    if (!accessToken) {
      return false;
    }

    try {
      const decodedToken: any = jwt.jwtDecode(accessToken);
      // Si el token tiene exp, verificamos que aún no haya expirado.
      if (decodedToken?.exp) {
        return decodedToken.exp * 1000 > Date.now();
      }
      return true;
    } catch {
      return false;
    }
  }

  getAuthFromSessionStorage(): any {
    try {
      const lsValue = this.getToken();
      if (!lsValue) {
        return undefined;
      }
      const decodedToken: any = jwt.jwtDecode(lsValue);

      return decodedToken;
    } catch (error) {
      console.error(error);
      return undefined;
    }
  }

  getRoleInfoByToken(): { roleId: number, roleName: string } | undefined {
    try {
      const decodedToken: any = this.getAuthFromSessionStorage();
      const roleId = decodedToken.rol_id;
      let roleName = '';

      if (roleId === 1) {
        roleName = 'Administrador';
      } else if (roleId === 2) {
        roleName = 'Usuario';
      } else {
        return undefined;
      }

      return { roleId, roleName };
    } catch (error) {
      console.error(error);
      return undefined;
    }
  }

  logout(): void {
    sessionStorage.removeItem(this.TOKEN_KEY);
    // Limpieza de claves antiguas para evitar sesiones residuales.
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('currentUser');
    this.currentUserSubject.next({});
    this.router.navigate(['/authentication/signin']);
  }

  getTokenFromSessionStorage(): string | null {
    return this.getToken();
  }

  login(email: string, password: string): Observable<any> {
    const endpoint = `${this.urlBaseServices}/api/v1/auth/login`;
    return this.http.post<any>(endpoint, { email, password });
  }

  setToken(token: string): void {
    sessionStorage.setItem(this.TOKEN_KEY, token);
    sessionStorage.removeItem('token');

    const decodedToken = this.getAuthFromSessionStorage();
    if (decodedToken) {
      this.currentUserSubject.next(decodedToken);
    }
  }

  getToken(): string | null {
    return sessionStorage.getItem(this.TOKEN_KEY);
  }

  isAdminLogged(): boolean {
    const userInfo = this.getAuthFromSessionStorage();
    return userInfo?.rol_id === 1;
  }

  isUserLogged(): boolean {
    const userInfo = this.getAuthFromSessionStorage();
    return userInfo?.rol_id === 2;
  }

}
