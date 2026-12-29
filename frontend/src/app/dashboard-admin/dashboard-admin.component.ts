import { BaseChartDirective } from 'ng2-charts';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ReportesService } from '../reportes.service';
import { ExportService } from '../services/export.service';
import { AuthService } from '../services/auth.service';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, BaseChartDirective],
  selector: 'app-dashboard-admin',
  template: `
    <div class="p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-screen font-sans">
      
      <!-- Header -->
      <div class="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">{{ isSuperAdmin ? 'Dashboard Global' : 'Mi Dashboard' }}</h2>
          <p class="text-slate-500 text-sm sm:text-base mt-1">{{ isSuperAdmin ? 'Resumen de actividad y métricas financieras de todo el sistema SaaS.' : 'Resumen de actividad y métricas de tu empresa.' }}</p>
        </div>
        <div class="flex items-center gap-3">
          <div class="bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 flex items-center gap-2">
            <svg class="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            <span class="text-sm font-semibold text-slate-700">Hoy: {{ fechaActual | date:'longDate' }}</span>
          </div>
        </div>
      </div>

      <!-- 1. KPI Cards (Fila de Métricas Principales) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <!-- Empresas Registradas / Total Ventas -->
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow relative overflow-hidden group">
          <div class="absolute right-0 top-0 w-24 h-24 bg-blue-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
          <div class="flex justify-between items-start relative z-10">
            <div>
              <p class="text-slate-500 text-sm font-semibold uppercase tracking-wider mb-1">{{ isSuperAdmin ? 'Empresas' : 'Total Ventas' }}</p>
              <h3 class="text-3xl font-black text-slate-800">{{ stats.empresas }}</h3>
              <div class="flex items-center gap-1 mt-2 text-sm">
                <span class="text-emerald-500 font-medium flex items-center">
                  <svg class="w-4 h-4 mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>
                  12%
                </span>
                <span class="text-slate-400">vs mes anterior</span>
              </div>
            </div>
            <div class="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-inner">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
            </div>
          </div>
        </div>

        <!-- Administradores / Total Compras -->
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow relative overflow-hidden group">
          <div class="absolute right-0 top-0 w-24 h-24 bg-purple-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
          <div class="flex justify-between items-start relative z-10">
            <div>
              <p class="text-slate-500 text-sm font-semibold uppercase tracking-wider mb-1">{{ isSuperAdmin ? 'Administradores' : 'Total Compras' }}</p>
              <h3 class="text-3xl font-black text-slate-800">{{ stats.admins }}</h3>
              <div class="flex items-center gap-1 mt-2 text-sm">
                <span class="text-emerald-500 font-medium flex items-center">
                  <svg class="w-4 h-4 mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>
                  5%
                </span>
                <span class="text-slate-400">vs mes anterior</span>
              </div>
            </div>
            <div class="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-inner">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
            </div>
          </div>
        </div>

        <!-- Ingresos -->
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow relative overflow-hidden group">
          <div class="absolute right-0 top-0 w-24 h-24 bg-emerald-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
          <div class="flex justify-between items-start relative z-10">
            <div>
              <p class="text-slate-500 text-sm font-semibold uppercase tracking-wider mb-1">Ingresos</p>
              <h3 class="text-3xl font-black text-slate-800">{{ stats.ingresos | currency:'COP':'symbol':'1.0-0' }}</h3>
              <div class="flex items-center gap-1 mt-2 text-sm">
                <span class="text-emerald-500 font-medium flex items-center">
                  <svg class="w-4 h-4 mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>
                  18%
                </span>
                <span class="text-slate-400">vs mes anterior</span>
              </div>
            </div>
            <div class="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
          </div>
        </div>

        <!-- Ganancias Neta -->
        <div class="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow relative overflow-hidden group">
          <div class="absolute -right-4 -top-4 w-32 h-32 bg-white/5 rounded-full blur-xl transition-transform group-hover:scale-125"></div>
          <div class="flex justify-between items-start relative z-10">
            <div>
              <p class="text-slate-300 text-sm font-semibold uppercase tracking-wider mb-1">Ganancias Neta</p>
              <h3 class="text-3xl font-black text-white">{{ stats.ganancias | currency:'COP':'symbol':'1.0-0' }}</h3>
              <div class="flex items-center gap-1 mt-2 text-sm">
                <span class="text-emerald-400 font-medium flex items-center">
                  <svg class="w-4 h-4 mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>
                  24%
                </span>
                <span class="text-slate-400">vs mes anterior</span>
              </div>
            </div>
            <div class="w-12 h-12 rounded-xl bg-white/10 text-white flex items-center justify-center shadow-inner backdrop-blur-sm border border-white/10">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Alertas de Stock Bajo / Por Agotarse -->
      <div *ngIf="productosAgotandose.length > 0" class="mb-6 p-5 bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-orange-500/10 border border-rose-200/80 rounded-2xl shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div class="flex items-center gap-3">
            <div class="p-2 bg-rose-100 text-rose-600 rounded-xl">
              <svg class="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path>
              </svg>
            </div>
            <div>
              <h4 class="font-bold text-slate-800 text-base">Alertas de Stock Bajo / Por Agotarse</h4>
              <p class="text-xs text-slate-500">Hay {{ productosAgotandose.length }} producto(s) que han alcanzado o están por debajo de su stock mínimo.</p>
            </div>
          </div>
          <span class="bg-rose-100 text-rose-700 text-xs font-black px-3 py-1 rounded-full border border-rose-200 shadow-2xs">
            {{ productosAgotandose.length }} por reponer
          </span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div *ngFor="let p of productosAgotandose" class="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between hover:border-rose-300 transition-colors">
            <div class="min-w-0 flex-1 pr-2">
              <p class="text-xs font-bold text-slate-800 truncate">{{ p.nombre }}</p>
              <p class="text-[11px] text-slate-400 font-mono mt-0.5">{{ p.sku }} · {{ p.categoria }}</p>
            </div>
            <div class="text-right flex-shrink-0">
              <span class="inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase shadow-2xs"
                    [ngClass]="{
                      'bg-red-100 text-red-700 border border-red-200': p.nivel === 'AGOTADO',
                      'bg-rose-100 text-rose-700 border border-rose-200': p.nivel === 'CRITICO',
                      'bg-amber-100 text-amber-800 border border-amber-200': p.nivel === 'LIMITE'
                    }">
                {{ p.nivel === 'AGOTADO' ? '¡AGOTADO!' : (p.nivel === 'CRITICO' ? 'CRÍTICO' : 'STOCK MÍNIMO') }}
              </span>
              <p class="text-[11px] font-bold text-slate-600 mt-0.5">
                <span [class.text-rose-600]="p.stock_actual <= p.stock_minimo">{{ p.stock_actual }} und</span>
                <span class="text-slate-400 font-normal"> / mín {{ p.stock_minimo }}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Alertas de Vencimiento de Lotes (FEFO) (Directamente debajo) -->
      <div *ngIf="alertasVencimiento.length > 0" class="mb-8 p-5 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-purple-500/10 border border-amber-200/90 rounded-2xl shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div class="flex items-center gap-3">
            <div class="p-2 bg-rose-100 text-rose-600 rounded-xl">
              <svg class="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            <div>
              <h4 class="font-bold text-slate-800 text-base">Alertas de Vencimiento de Lotes (FEFO)</h4>
              <p class="text-xs text-slate-500">Hay {{ alertasVencimiento.length }} lote(s) en estado crítico o próximos a vencer en los próximos 7 días.</p>
            </div>
          </div>
          <span class="bg-rose-100 text-rose-700 text-xs font-black px-3 py-1 rounded-full border border-rose-200 shadow-2xs">
            {{ alertasVencimiento.length }} en riesgo
          </span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div *ngFor="let al of alertasVencimiento" class="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between hover:border-amber-300 transition-colors">
            <div class="min-w-0 flex-1 pr-2">
              <p class="text-xs font-bold text-slate-800 truncate">{{ al.producto_nombre }}</p>
              <p class="text-[11px] text-slate-400 font-mono mt-0.5">Lote: {{ al.numero_lote || 'S/N' }} | Stock: {{ al.stock_actual }} und</p>
            </div>
            <div class="text-right flex-shrink-0">
              <span class="inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase shadow-2xs"
                    [ngClass]="al.nivel_critico === 'VENCIDO' ? 'bg-red-100 text-red-700 border border-red-200' : (al.nivel_critico === 'INMINENTE' ? 'bg-orange-100 text-orange-700 border border-orange-200' : 'bg-yellow-100 text-yellow-800 border border-yellow-200')">
                {{ al.nivel_critico === 'VENCIDO' ? '¡Vencido!' : al.dias_restantes + ' días' }}
              </span>
              <p class="text-[10px] text-slate-400 mt-0.5">{{ al.fecha_vencimiento | date:'dd/MM/yyyy' }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Charts Section -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        <!-- Bar Chart: Ingresos vs Gastos vs Ganancias -->
        <div [class.lg:col-span-3]="!isSuperAdmin" [class.lg:col-span-2]="isSuperAdmin" class="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
            <div>
              <h3 class="text-lg font-bold text-slate-800">Flujo Financiero</h3>
              <p class="text-sm text-slate-500">{{ isSuperAdmin ? 'Comparativa por Empresa · ' + periodoFlujoLabel : 'Ingresos vs Gastos vs Ganancias (' + periodoFlujoLabel + ')' }}</p>
            </div>
            <div class="flex items-center gap-2 w-full sm:w-auto">
              <div class="hidden md:inline-flex bg-slate-100 p-1 rounded-xl gap-0.5">
                <button
                  *ngFor="let opt of periodosFlujo"
                  type="button"
                  (click)="cambiarPeriodoFlujo(opt.value)"
                  class="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                  [ngClass]="periodoFlujo === opt.value ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'">
                  {{ opt.label }}
                </button>
              </div>
              <select
                [(ngModel)]="periodoFlujo"
                (ngModelChange)="cambiarPeriodoFlujo($event)"
                class="md:hidden w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block px-3 py-2">
                <option *ngFor="let opt of periodosFlujo" [value]="opt.value">{{ opt.label }}</option>
              </select>
            </div>
          </div>
          <div class="flex-grow relative h-72 w-full">
            <div *ngIf="cargandoFlujo" class="absolute inset-0 z-10 bg-white/70 backdrop-blur-[1px] flex items-center justify-center rounded-xl">
              <div class="w-7 h-7 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            </div>
            <canvas baseChart
              [datasets]="barChartData"
              [labels]="barChartLabels"
              [options]="barChartOptions"
              [legend]="true"
              [type]="'bar'">
            </canvas>
          </div>
        </div>

        <!-- Doughnut Chart: Artículos por Empresa -->
        <div *ngIf="isSuperAdmin" class="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col">
           <div class="mb-4">
              <h3 class="text-lg font-bold text-slate-800">Artículos por Empresa</h3>
              <p class="text-sm text-slate-500">Distribución de inventario top</p>
            </div>
          <div class="flex-grow relative flex items-center justify-center h-64 w-full">
            <canvas baseChart
              [datasets]="doughnutChartData"
              [labels]="doughnutChartLabels"
              [options]="doughnutChartOptions"
              [legend]="true"
              [type]="'doughnut'">
            </canvas>
          </div>
        </div>
      </div>

      <!-- Top Productos Table -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div class="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 class="text-lg font-bold text-slate-800">Top 10 Artículos Más Vendidos</h3>
            <p class="text-sm text-slate-500">{{ isSuperAdmin ? 'Los productos con mejor rendimiento en todas las empresas.' : 'Tus productos con mejor rendimiento.' }}</p>
          </div>
          <div class="flex items-center gap-3 w-full sm:w-auto">
            <div class="relative w-full sm:w-64">
              <svg class="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              <input type="text" placeholder="Buscar producto..." [(ngModel)]="searchTerm" (input)="currentPage = 1" class="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50">
            </div>
            <button (click)="exportarExcel()" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2" title="Exportar a Excel">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              Excel
            </button>
            <button (click)="exportarPDF()" class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2" title="Exportar a PDF">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              PDF
            </button>
          </div>
        </div>
        
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wider">
                <th class="p-4 font-semibold">Producto</th>
                <th *ngIf="isSuperAdmin" class="p-4 font-semibold">
                  Empresa
                  <select [(ngModel)]="filterEmpresa" (change)="currentPage = 1" class="ml-2 border border-slate-200 rounded text-xs bg-white font-normal text-slate-700 px-1 py-0.5">
                    <option value="">Todas</option>
                    <option *ngFor="let emp of getEmpresasUnicas()" [value]="emp">{{ emp }}</option>
                  </select>
                </th>
                <th class="p-4 font-semibold">SKU</th>
                <th class="p-4 font-semibold text-right">Cant. Vendida</th>
                <th class="p-4 font-semibold text-right">Ingresos</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let item of paginatedProductos; let i = index" class="hover:bg-slate-50/50 transition-colors group">
                <td class="p-4">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold shadow-sm border border-indigo-100">
                       {{ i + 1 + startIndex }}
                    </div>
                    <div>
                      <p class="font-bold text-slate-800">{{ item.producto }}</p>
                      <p class="text-xs text-slate-500">{{ item.categoria || 'General' }}</p>
                    </div>
                  </div>
                </td>
                <td *ngIf="isSuperAdmin" class="p-4 text-slate-600 text-sm font-medium">
                  <span class="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-xs font-semibold">{{ item.empresa || 'SaaS Default' }}</span>
                </td>
                <td class="p-4 text-slate-500 text-sm font-mono">{{ item.sku }}</td>
                <td class="p-4 text-slate-800 text-sm font-bold text-right">{{ item.cantidad_vendida | number }}</td>
                <td class="p-4 text-emerald-600 text-sm font-bold text-right">{{ item.ingresos_generados | currency:'COP':'symbol':'1.0-0' }}</td>
              </tr>
              <tr *ngIf="paginatedProductos.length === 0">
                <td colspan="5" class="p-12 text-center text-slate-500">
                  <svg class="w-12 h-12 mx-auto text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path></svg>
                  <p class="text-lg font-medium text-slate-600">No se encontraron productos.</p>
                  <p class="text-sm">Intenta con otros términos de búsqueda.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Paginación -->
        <div class="bg-white border-t border-slate-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <span class="text-sm text-slate-500">Mostrar</span>
            <select [(ngModel)]="pageSize" (change)="changePageSize()" class="border border-slate-200 rounded-lg text-sm px-3 py-1.5 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50 text-slate-700 outline-none">
              <option [ngValue]="5">5</option>
              <option [ngValue]="10">10</option>
              <option [ngValue]="25">25</option>
            </select>
            <p class="text-sm text-slate-500 hidden sm:block">
              Mostrando <span class="font-semibold text-slate-700">{{ filteredProductos.length > 0 ? startIndex + 1 : 0 }}</span> a <span class="font-semibold text-slate-700">{{ endIndex }}</span> de <span class="font-semibold text-slate-700">{{ filteredProductos.length }}</span>
            </p>
          </div>
          
          <nav class="relative z-0 inline-flex rounded-lg shadow-sm -space-x-px" aria-label="Pagination">
            <button (click)="previousPage()" [disabled]="currentPage === 1" class="relative inline-flex items-center px-3 py-2 rounded-l-lg border border-slate-200 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition-colors">
              <span class="sr-only">Anterior</span>
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>
            </button>
            <button (click)="nextPage()" [disabled]="currentPage === totalPages" class="relative inline-flex items-center px-3 py-2 rounded-r-lg border border-slate-200 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition-colors">
              <span class="sr-only">Siguiente</span>
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
            </button>
          </nav>
        </div>
      </div>
    </div>
  `
})
export class DashboardAdminComponent implements OnInit {
  fechaActual = new Date();
  
  isSuperAdmin = false;

  // KPI Stats
  stats = {
    empresas: 0,
    admins: 0,
    ingresos: 0,
    gastos: 0,
    ganancias: 0
  };

  alertasVencimiento: any[] = [];
  productosAgotandose: any[] = [];
  topProductos: any[] = [];
  
  // Paginación y Búsqueda
  searchTerm = '';
  currentPage = 1;
  pageSize = 5;
  filterEmpresa = '';

  getEmpresasUnicas() {
    const empresas = this.topProductos.map(p => p.empresa);
    return Array.from(new Set(empresas));
  }
  
  get filteredProductos() {
    let source = this.topProductos;

    if (this.filterEmpresa) {
      source = source.filter(p => p.empresa === this.filterEmpresa);
    }

    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      source = source.filter(p => 
        p.producto.toLowerCase().includes(term) || 
        p.sku.toLowerCase().includes(term) ||
        (p.categoria && p.categoria.toLowerCase().includes(term)) ||
        (p.empresa && p.empresa.toLowerCase().includes(term)) ||
        p.cantidad_vendida.toString().includes(term) ||
        p.ingresos_generados.toString().includes(term)
      );
    }
    
    return source;
  }
  
  get paginatedProductos() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredProductos.slice(start, start + this.pageSize);
  }

  get totalPages() { return Math.ceil(this.filteredProductos.length / this.pageSize) || 1; }
  get startIndex() { return (this.currentPage - 1) * this.pageSize; }
  get endIndex() { const end = this.currentPage * this.pageSize; return end > this.filteredProductos.length ? this.filteredProductos.length : end; }
  
  changePageSize() { this.currentPage = 1; }
  previousPage() { if (this.currentPage > 1) this.currentPage--; }
  nextPage() { if (this.currentPage < this.totalPages) this.currentPage++; }
  
  // --- CHART CONFIGURATION (V2 SYNTAX) ---

  periodoFlujo: 'dias' | 'semana' | 'mes' | 'trimestre' | 'semestre' | 'anio' = 'mes';
  cargandoFlujo = false;
  readonly periodosFlujo: Array<{
    value: 'dias' | 'semana' | 'mes' | 'trimestre' | 'semestre' | 'anio';
    label: string;
    subtitle: string;
  }> = [
    { value: 'dias', label: 'Días', subtitle: 'Últimos 7 días' },
    { value: 'semana', label: 'Semana', subtitle: 'Últimas 4 semanas' },
    { value: 'mes', label: 'Mes', subtitle: 'Últimos 12 meses' },
    { value: 'trimestre', label: 'Trimestre', subtitle: 'Últimos 4 trimestres' },
    { value: 'semestre', label: 'Semestre', subtitle: 'Últimos 2 semestres' },
    { value: 'anio', label: 'Año', subtitle: 'Últimos 5 años' },
  ];

  get periodoFlujoLabel(): string {
    return (
      this.periodosFlujo.find((p) => p.value === this.periodoFlujo)?.subtitle ||
      'Últimos 12 meses'
    );
  }

  // Flujo Financiero Chart (Bar)
  public barChartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: {
        callbacks: {
          label: (ctx: any) => {
            const val = Number(ctx.parsed?.y ?? 0);
            return `${ctx.dataset.label}: $${val.toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
          },
        },
      },
    },
    scales: {
      y: {
        ticks: {
          callback: (value: any) =>
            '$' + Number(value).toLocaleString('es-CO', { maximumFractionDigits: 0 }),
        },
      },
    },
  };

  public barChartLabels: string[] = [];
  public barChartData: any[] = [
    { data: [], label: 'Ingresos', backgroundColor: '#10b981', borderRadius: 6 },
    { data: [], label: 'Gastos', backgroundColor: '#f43f5e', borderRadius: 6 },
    { data: [], label: 'Ganancias', backgroundColor: '#6366f1', borderRadius: 6 }
  ];

  // Artículos por Empresa Chart (Doughnut)
  public doughnutChartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
  };

  public doughnutChartLabels: string[] = ['Tech Store', 'FarmaSalud', 'SuperMarket', 'Moda Center', 'Otros'];
  public doughnutChartData: any[] = [
    {
      data: [4500, 3200, 2800, 2100, 1500],
      backgroundColor: ['#6366f1', '#3b82f6', '#0ea5e9', '#14b8a6', '#94a3b8']
    }
  ];

  constructor(private reportesService: ReportesService, private exportService: ExportService, private authService: AuthService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    const user = this.authService.currentUser();
    if (user && user.role === 'SUPER_ADMIN') {
      this.isSuperAdmin = true;
    }
    this.cargarDatosReales();
  }

  cargarDatosReales() {
    if (this.isSuperAdmin) {
      this.reportesService.getSuperAdminDashboardStats().subscribe({
        next: (data) => {
          if (data) {
            this.stats = data;
            this.cdr.detectChanges();
          }
        },
        error: (err) => console.error('Error fetching dashboard stats', err)
      });

      this.reportesService.getSuperAdminTopProductos().subscribe({
        next: (data) => {
          if (data) {
            this.topProductos = data;
            
            // Actualizar Doughnut Chart
            let obj: any = {};
            data.forEach((p: any) => {
              const emp = p.empresa || 'SaaS Default';
              obj[emp] = (obj[emp] || 0) + Number(p.cantidad_vendida);
            });
            this.doughnutChartLabels = Object.keys(obj);
            this.doughnutChartData = [{
              data: Object.values(obj),
              backgroundColor: ['#6366f1', '#3b82f6', '#0ea5e9', '#14b8a6', '#94a3b8']
            }];
            this.cdr.detectChanges();
          }
        },
        error: (err) => console.error('Error fetching top products', err)
      });

      this.cargarFlujoFinanciero();
    } else {
      this.reportesService.getAdminDashboardStats().subscribe({
        next: (data) => {
          if (data) {
            this.stats = data;
            this.cdr.detectChanges();
          }
        },
        error: (err) => console.error('Error fetching dashboard stats admin', err)
      });

      this.cargarFlujoFinanciero();

      this.reportesService.getTopProductos().subscribe({
        next: (data) => {
          if (data) {
            this.topProductos = data;
            this.cdr.detectChanges();
          }
        },
        error: (err) => console.error('Error fetching top products admin', err)
      });

      this.reportesService.getAlertasVencimientos(7).subscribe({
        next: (data) => {
          this.alertasVencimiento = data || [];
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error fetching alertas vencimientos', err)
      });

      this.cargarProductosAgotandose();
    }
  }

  cambiarPeriodoFlujo(
    periodo: 'dias' | 'semana' | 'mes' | 'trimestre' | 'semestre' | 'anio',
  ) {
    this.periodoFlujo = periodo;
    this.cargarFlujoFinanciero();
  }

  cargarFlujoFinanciero() {
    this.cargandoFlujo = true;
    this.cdr.detectChanges();

    if (this.isSuperAdmin) {
      this.reportesService.getSuperAdminFinanzasGlobales(this.periodoFlujo).subscribe({
        next: (data) => {
          this.cargandoFlujo = false;
          if (data && data.length > 0) {
            this.barChartLabels = data.map((d) => d.nombre);
            this.barChartData = [
              { data: data.map((d) => d.total_ventas), label: 'Ingresos', backgroundColor: '#10b981', borderRadius: 6 },
              { data: data.map((d) => d.inversion_compras), label: 'Gastos', backgroundColor: '#f43f5e', borderRadius: 6 },
              { data: data.map((d) => d.ganancia_bruta), label: 'Ganancias', backgroundColor: '#6366f1', borderRadius: 6 },
            ];
          } else {
            this.barChartLabels = [];
            this.barChartData = [
              { data: [], label: 'Ingresos', backgroundColor: '#10b981', borderRadius: 6 },
              { data: [], label: 'Gastos', backgroundColor: '#f43f5e', borderRadius: 6 },
              { data: [], label: 'Ganancias', backgroundColor: '#6366f1', borderRadius: 6 },
            ];
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.cargandoFlujo = false;
          console.error('Error fetching global finances', err);
          this.cdr.detectChanges();
        },
      });
      return;
    }

    this.reportesService.getAdminFlujoFinanciero(this.periodoFlujo).subscribe({
      next: (res) => {
        this.cargandoFlujo = false;
        if (res) {
          this.barChartLabels = res.labels || [];
          this.barChartData = [
            { data: res.ingresos || [], label: 'Ingresos', backgroundColor: '#10b981', borderRadius: 6 },
            { data: res.gastos || [], label: 'Gastos', backgroundColor: '#f43f5e', borderRadius: 6 },
            { data: res.ganancias || [], label: 'Ganancias', backgroundColor: '#6366f1', borderRadius: 6 },
          ];
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargandoFlujo = false;
        console.error('Error fetching flujo financiero admin', err);
        this.cdr.detectChanges();
      },
    });
  }

  cargarProductosAgotandose() {
    this.reportesService.getProductos().subscribe({
      next: (data) => {
        if (data && Array.isArray(data)) {
          this.productosAgotandose = data
            .filter(p => p.is_active !== false)
            .map(p => {
              const variante = p.variantes && p.variantes.length > 0 ? p.variantes[0] : null;
              const stockActual = variante ? Number(variante.stock_actual) : 0;
              const stockMinimo = variante ? Number(variante.stock_minimo) : 10;
              return {
                id: p.id,
                nombre: p.nombre,
                sku: variante ? variante.sku : '',
                categoria: p.categoria?.nombre || p.subcategoria?.nombre || 'General',
                stock_actual: stockActual,
                stock_minimo: stockMinimo,
                nivel: stockActual <= 0 ? 'AGOTADO' : (stockActual < stockMinimo ? 'CRITICO' : 'LIMITE')
              };
            })
            .filter(p => p.stock_actual <= p.stock_minimo)
            .sort((a, b) => a.stock_actual - b.stock_actual);
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Error fetching productos agotandose', err)
    });
  }

  // --- EXPORTACIÓN ---
  exportarExcel() {
    const dataToExport = this.filteredProductos.map(item => ({
      'Producto': item.producto,
      'Empresa': item.empresa || 'SaaS Default',
      'SKU': item.sku,
      'Cantidad Vendida': item.cantidad_vendida,
      'Ingresos Generados': `$${Number(item.ingresos_generados).toLocaleString('es-CO', { maximumFractionDigits: 0 })}`
    }));
    this.exportService.exportarExcel(dataToExport, 'Top_Articulos_Mas_Vendidos');
  }

  exportarPDF() {
    const columns = ['Producto', 'Empresa', 'SKU', 'Cantidad', 'Ingresos'];
    const dataToExport = this.filteredProductos.map(item => [
      item.producto,
      item.empresa || 'SaaS Default',
      item.sku,
      item.cantidad_vendida.toString(),
      `$${Number(item.ingresos_generados).toLocaleString('es-CO', { maximumFractionDigits: 0 })}`
    ]);
    this.exportService.exportarPDF(columns, dataToExport, 'Top Artículos Más Vendidos Global');
  }
}
