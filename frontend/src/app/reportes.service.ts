import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ReportesService {
  private readonly API_URL = `${environment.apiUrl}/reportes`;

  constructor(private http: HttpClient) {}

  getCierreCaja(fecha: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/cierre-caja?fecha=${fecha}`);
  }

  getVentasHistoricas(fechaInicio: string, fechaFin: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/ventas-historicas?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`);
  }

  getTopProductos(): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/top-productos`);
  }

  getSuperAdminDashboardStats(): Observable<any> {
    return this.http.get<any>(`${this.API_URL}/superadmin/dashboard-stats`);
  }

  getAdminDashboardStats(): Observable<any> {
    return this.http.get<any>(`${this.API_URL}/admin/dashboard-stats`);
  }

  getSuperAdminTopProductos(): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/superadmin/top-productos`);
  }

  getSuperAdminFinanzasGlobales(periodo?: string): Observable<any[]> {
    const query = periodo ? `?periodo=${encodeURIComponent(periodo)}` : '';
    return this.http.get<any[]>(`${this.API_URL}/superadmin/finanzas-globales${query}`);
  }

  getAdminFlujoFinanciero(
    periodo: 'dias' | 'semana' | 'mes' | 'trimestre' | 'semestre' | 'anio' = 'mes',
  ): Observable<{
    periodo: string;
    labels: string[];
    ingresos: number[];
    gastos: number[];
    ganancias: number[];
  }> {
    return this.http.get<any>(
      `${this.API_URL}/admin/flujo-financiero?periodo=${encodeURIComponent(periodo)}`,
    );
  }

  getAlertasVencimientos(dias: number = 7): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/alertas/vencimientos?dias=${dias}`);
  }

  getProductos(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/productos`);
  }
}
