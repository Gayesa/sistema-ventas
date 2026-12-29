import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Venta } from '../ventas/entities/venta.entity';
import { DetalleVenta } from '../ventas/entities/detalle-venta.entity';
import { Empresa } from '../empresas/entities/empresa.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Compra } from '../compras/entities/compra.entity';
import { InventarioLote } from '../inventario/entities/inventario-lote.entity';

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(Venta)
    private readonly ventaRepository: Repository<Venta>,
    @InjectRepository(DetalleVenta)
    private readonly ventaDetalleRepository: Repository<DetalleVenta>,
    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(Compra)
    private readonly compraRepository: Repository<Compra>,
    @InjectRepository(InventarioLote)
    private readonly inventarioLoteRepository: Repository<InventarioLote>,
  ) {}

  async obtenerCierreCaja(empresaId: string, fecha: string) {
    return await this.ventaRepository
      .createQueryBuilder('venta')
      .select('venta.metodo_pago', 'metodo_pago')
      .addSelect('SUM(venta.total)', 'total')
      .where('venta.empresa_id = :empresaId', { empresaId })
      .andWhere('DATE(venta.fecha_creacion) = :fecha', { fecha })
      .groupBy('venta.metodo_pago')
      .getRawMany();
  }

  async obtenerVentasHistoricas(empresaId: string, fechaInicio: string, fechaFin: string) {
    return await this.ventaRepository
      .createQueryBuilder('venta')
      .leftJoin('venta.detalles', 'detalle')
      .select('DATE(venta.fecha_creacion)', 'fecha')
      .addSelect('SUM(detalle.precio_venta * detalle.cantidad)', 'total_ingresos')
      .addSelect('SUM(detalle.precio_compra * detalle.cantidad)', 'total_costos')
      .addSelect('SUM((detalle.precio_venta - detalle.precio_compra) * detalle.cantidad)', 'ganancia_neta')
      .where('venta.empresa_id = :empresaId', { empresaId })
      .andWhere('DATE(venta.fecha_creacion) BETWEEN :fechaInicio AND :fechaFin', { fechaInicio, fechaFin })
      .groupBy('DATE(venta.fecha_creacion)')
      .orderBy('DATE(venta.fecha_creacion)', 'ASC')
      .getRawMany();
  }

  async obtenerTopProductos(empresaId: string) {
    return await this.ventaDetalleRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.venta', 'venta')
      .select('detalle.nombre_producto', 'producto')
      .addSelect('detalle.variante_id', 'sku')
      .addSelect('SUM(detalle.cantidad)', 'cantidad_vendida')
      .addSelect('SUM(detalle.precio_venta * detalle.cantidad)', 'ingresos_generados')
      .where('venta.empresa_id = :empresaId', { empresaId })
      .groupBy('detalle.producto_id, detalle.nombre_producto, detalle.variante_id')
      .orderBy('SUM(detalle.cantidad)', 'DESC')
      .limit(10)
      .getRawMany();
  }

  // ---- MÉTODOS SUPER_ADMIN ----
  
  async obtenerListadoEmpresas() {
    return await this.empresaRepository.find();
  }

  async obtenerDirectorioAdministradores() {
    return await this.usuarioRepository.find({
      where: { rol: 'ADMIN_TIENDA' }
    });
  }

  async obtenerFinanzasGlobales(periodo?: string) {
    const startDate = periodo ? this.resolvePeriodStartDate(periodo) : null;

    const ventasQb = this.ventaRepository
      .createQueryBuilder('venta')
      .select('venta.empresa_id', 'empresa_id')
      .addSelect('SUM(venta.total)', 'total_ventas');

    const comprasQb = this.compraRepository
      .createQueryBuilder('compra')
      .select('compra.empresa_id', 'empresa_id')
      .addSelect('SUM(compra.total_compra)', 'total_compras');

    if (startDate) {
      ventasQb.where('venta.fecha >= :startDate', { startDate });
      comprasQb.where('compra.fecha_compra >= :startDate', { startDate });
    }

    const ventas = await ventasQb.groupBy('venta.empresa_id').getRawMany();
    const compras = await comprasQb.groupBy('compra.empresa_id').getRawMany();

    const empresas = await this.empresaRepository.find();

    return empresas.map(emp => {
      const v = ventas.find(v => String(v.empresa_id) === String(emp.id));
      const c = compras.find(c => String(c.empresa_id) === String(emp.id));
      const totalVentas = v ? Number(v.total_ventas) : 0;
      const totalCompras = c ? Number(c.total_compras) : 0;
      return {
        empresa_id: emp.id,
        nombre: emp.nombre,
        total_ventas: totalVentas,
        inversion_compras: totalCompras,
        ganancia_bruta: totalVentas - totalCompras
      };
    });
  }

  private resolvePeriodStartDate(periodo: string): Date {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    switch ((periodo || 'mes').toLowerCase()) {
      case 'dias':
        start.setDate(start.getDate() - 6);
        return start;
      case 'semana':
        start.setDate(start.getDate() - 27);
        return start;
      case 'trimestre':
        start.setMonth(start.getMonth() - 11, 1);
        return start;
      case 'semestre':
        start.setMonth(start.getMonth() - 11, 1);
        return start;
      case 'anio':
        start.setFullYear(start.getFullYear() - 4, 0, 1);
        return start;
      case 'mes':
      default:
        start.setMonth(start.getMonth() - 11, 1);
        return start;
    }
  }

  async obtenerFlujoFinancieroAdmin(empresaId: string, rawPeriodo?: string) {
    const periodo = ['dias', 'semana', 'mes', 'trimestre', 'semestre', 'anio'].includes(
      (rawPeriodo || '').toLowerCase(),
    )
      ? (rawPeriodo || 'mes').toLowerCase()
      : 'mes';

    const now = new Date();
    const buckets: Array<{ key: string; label: string; start: Date; end: Date }> = [];
    const monthShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

    if (periodo === 'dias') {
      // Últimos 7 días
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const end = new Date(d);
        end.setHours(23, 59, 59, 999);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const label = `${String(d.getDate()).padStart(2, '0')} ${monthShort[d.getMonth()]}`;
        buckets.push({ key, label, start: d, end });
      }
    } else if (periodo === 'semana') {
      // Últimas 4 semanas (bloques de 7 días hasta hoy)
      for (let i = 3; i >= 0; i--) {
        const end = new Date(now);
        end.setHours(23, 59, 59, 999);
        end.setDate(end.getDate() - i * 7);
        const start = new Date(end);
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - 6);
        const label = `${String(start.getDate()).padStart(2, '0')} ${monthShort[start.getMonth()]} - ${String(end.getDate()).padStart(2, '0')} ${monthShort[end.getMonth()]}`;
        buckets.push({ key: `W${3 - i}`, label, start, end });
      }
    } else if (periodo === 'mes') {
      // Últimos 12 meses
      for (let i = 11; i >= 0; i--) {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1, 0, 0, 0, 0);
        const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
        const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
        const label = `${monthShort[start.getMonth()]} ${String(start.getFullYear()).slice(-2)}`;
        buckets.push({ key, label, start, end });
      }
    } else if (periodo === 'trimestre') {
      // Últimos 4 trimestres
      const currentQ = Math.floor(now.getMonth() / 3);
      for (let i = 3; i >= 0; i--) {
        const totalQ = now.getFullYear() * 4 + currentQ - i;
        const year = Math.floor(totalQ / 4);
        const q = ((totalQ % 4) + 4) % 4;
        const start = new Date(year, q * 3, 1, 0, 0, 0, 0);
        const end = new Date(year, q * 3 + 3, 0, 23, 59, 59, 999);
        const key = `${year}-Q${q + 1}`;
        const label = `T${q + 1} ${year}`;
        buckets.push({ key, label, start, end });
      }
    } else if (periodo === 'semestre') {
      // Últimos 2 semestres
      const currentS = now.getMonth() < 6 ? 0 : 1;
      for (let i = 1; i >= 0; i--) {
        const totalS = now.getFullYear() * 2 + currentS - i;
        const year = Math.floor(totalS / 2);
        const s = ((totalS % 2) + 2) % 2;
        const start = new Date(year, s * 6, 1, 0, 0, 0, 0);
        const end = new Date(year, s * 6 + 6, 0, 23, 59, 59, 999);
        const key = `${year}-S${s + 1}`;
        const label = s === 0 ? `S1 ${year} (Ene-Jun)` : `S2 ${year} (Jul-Dic)`;
        buckets.push({ key, label, start, end });
      }
    } else {
      // Últimos 5 años
      for (let i = 4; i >= 0; i--) {
        const year = now.getFullYear() - i;
        const start = new Date(year, 0, 1, 0, 0, 0, 0);
        const end = new Date(year, 11, 31, 23, 59, 59, 999);
        buckets.push({ key: String(year), label: String(year), start, end });
      }
    }

    const rangeStart = buckets[0].start;
    const rangeEnd = buckets[buckets.length - 1].end;

    const [ventas, compras] = await Promise.all([
      this.ventaRepository
        .createQueryBuilder('venta')
        .select(['venta.fecha', 'venta.total', 'venta.estado'])
        .where('venta.empresa_id::text = :empresaId::text', { empresaId })
        .andWhere('venta.fecha >= :rangeStart AND venta.fecha <= :rangeEnd', {
          rangeStart,
          rangeEnd,
        })
        .getMany(),
      this.compraRepository
        .createQueryBuilder('compra')
        .select(['compra.fecha_compra', 'compra.total_compra'])
        .where('compra.empresa_id::text = :empresaId::text', { empresaId })
        .andWhere(
          'compra.fecha_compra >= :rangeStart AND compra.fecha_compra <= :rangeEnd',
          { rangeStart, rangeEnd },
        )
        .getMany(),
    ]);

    const ingresosArr = new Array<number>(buckets.length).fill(0);
    const gastosArr = new Array<number>(buckets.length).fill(0);

    for (const v of ventas) {
      if (v.estado && ['ANULADA', 'CANCELADA'].includes(v.estado.toUpperCase())) {
        continue;
      }
      const ts = new Date(v.fecha).getTime();
      const idx = buckets.findIndex(
        (b) => ts >= b.start.getTime() && ts <= b.end.getTime(),
      );
      if (idx >= 0) {
        ingresosArr[idx] += Number(v.total || 0);
      }
    }

    for (const c of compras) {
      const ts = new Date(c.fecha_compra).getTime();
      const idx = buckets.findIndex(
        (b) => ts >= b.start.getTime() && ts <= b.end.getTime(),
      );
      if (idx >= 0) {
        gastosArr[idx] += Number(c.total_compra || 0);
      }
    }

    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

    return {
      periodo,
      labels: buckets.map((b) => b.label),
      ingresos: ingresosArr.map(round2),
      gastos: gastosArr.map(round2),
      ganancias: ingresosArr.map((ing, i) => round2(ing - gastosArr[i])),
    };
  }

  async obtenerDashboardStats() {
    const empresasCount = await this.empresaRepository.count();
    const adminsCount = await this.usuarioRepository.count({ where: { rol: 'ADMIN_TIENDA' } });
    
    const { totalIngresos } = await this.ventaRepository
      .createQueryBuilder('venta')
      .select('SUM(venta.total)', 'totalIngresos')
      .getRawOne();
      
    const { totalGastos } = await this.compraRepository
      .createQueryBuilder('compra')
      .select('SUM(compra.total_compra)', 'totalGastos')
      .getRawOne();

    const ingresos = Number(totalIngresos) || 0;
    const gastos = Number(totalGastos) || 0;

    return {
      empresas: empresasCount,
      admins: adminsCount,
      ingresos: ingresos,
      gastos: gastos,
      ganancias: ingresos - gastos
    };
  }

  async obtenerDashboardStatsAdmin(empresaId: string) {
    const { totalIngresos, countVentas } = await this.ventaRepository
      .createQueryBuilder('venta')
      .select('SUM(venta.total)', 'totalIngresos')
      .addSelect('COUNT(venta.id)', 'countVentas')
      .where('venta.empresa_id = :empresaId', { empresaId })
      .getRawOne();
      
    const { totalGastos, countCompras } = await this.compraRepository
      .createQueryBuilder('compra')
      .select('SUM(compra.total_compra)', 'totalGastos')
      .addSelect('COUNT(compra.id)', 'countCompras')
      .where('compra.empresa_id = :empresaId', { empresaId })
      .getRawOne();

    const ingresos = Number(totalIngresos) || 0;
    const gastos = Number(totalGastos) || 0;

    return {
      empresas: Number(countVentas) || 0, // Reutilizamos el campo para mostrar el contador de ventas
      admins: Number(countCompras) || 0,  // Reutilizamos el campo para mostrar el contador de compras
      ingresos: ingresos,
      gastos: gastos,
      ganancias: ingresos - gastos
    };
  }

  async obtenerTopProductosGlobales() {
    return await this.ventaDetalleRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.venta', 'venta')
      .innerJoin(Empresa, 'empresa', 'empresa.id::text = venta.empresa_id::text')
      .select('detalle.nombre_producto', 'producto')
      .addSelect("'General'", 'categoria')
      .addSelect('empresa.nombre', 'empresa')
      .addSelect('detalle.variante_id', 'sku')
      .addSelect('SUM(detalle.cantidad)', 'cantidad_vendida')
      .addSelect('SUM(detalle.precio_venta * detalle.cantidad)', 'ingresos_generados')
      .groupBy('detalle.producto_id, detalle.nombre_producto, empresa.nombre, detalle.variante_id')
      .orderBy('SUM(detalle.cantidad)', 'DESC')
      .limit(10)
      .getRawMany();
  }

  // ---- MÉTODOS EMPRESA (ADICIONALES) ----
  
  async obtenerReporteCompras(empresaId: string, fechaInicio: string, fechaFin: string) {
    const query = this.compraRepository.createQueryBuilder('compra')
      .where('compra.empresa_id = :empresaId', { empresaId });

    if (fechaInicio && fechaFin) {
      query.andWhere('DATE(compra.fecha_compra) BETWEEN :fechaInicio AND :fechaFin', { fechaInicio, fechaFin });
    }

    return await query.getMany();
  }

  /**
   * Retorna lotes activos (stock_actual > 0) cuya fecha de vencimiento esté a 7 días o menos de la fecha actual,
   * ordenados del más crítico al menos crítico (fecha_vencimiento ASC).
   */
  async obtenerAlertasVencimientos(empresaId: string, diasVentana: number = 7) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const fechaLimite = new Date(hoy);
    fechaLimite.setDate(fechaLimite.getDate() + diasVentana);
    fechaLimite.setHours(23, 59, 59, 999);

    const fechaLimiteStr = fechaLimite.toISOString().split('T')[0];

    const lotes = await this.inventarioLoteRepository
      .createQueryBuilder('lote')
      .innerJoinAndSelect('lote.producto', 'producto')
      .where('lote.empresa_id = :empresaId', { empresaId })
      .andWhere('lote.stock_actual > 0')
      .andWhere('lote.fecha_vencimiento <= :fechaLimite', { fechaLimite: fechaLimiteStr })
      .orderBy('lote.fecha_vencimiento', 'ASC')
      .addOrderBy('lote.stock_actual', 'DESC')
      .getMany();

    return lotes.map((lote) => {
      const fechaVenc = new Date(lote.fecha_vencimiento);
      const diffTime = fechaVenc.getTime() - hoy.getTime();
      const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let nivelCritico: 'VENCIDO' | 'INMINENTE' | 'ALERTA';
      if (diasRestantes < 0) {
        nivelCritico = 'VENCIDO';
      } else if (diasRestantes <= 3) {
        nivelCritico = 'INMINENTE';
      } else {
        nivelCritico = 'ALERTA';
      }

      return {
        id: lote.id,
        producto_id: lote.producto_id,
        producto_nombre: lote.producto?.nombre,
        numero_lote: lote.numero_lote,
        fecha_vencimiento: lote.fecha_vencimiento,
        stock_actual: Number(lote.stock_actual),
        dias_restantes: diasRestantes,
        nivel_critico: nivelCritico,
      };
    });
  }
}
