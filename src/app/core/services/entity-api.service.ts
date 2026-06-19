import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, delay, map, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ENTITY_CONFIGS, EntityConfig } from '../config/entity-config';
import { MOCK_DATA, MockDatabase } from './mock-data';
import { ApiResponse, Pagination } from '../models/supermercado.models';

@Injectable({ providedIn: 'root' })
export class EntityApiService {
  private mockDb: MockDatabase = structuredClone(MOCK_DATA);
  private apiBase = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  private extractData<T>(response: any): T {
    if (response && typeof response === 'object' && 'data' in response) {
      return response.data as T;
    }
    return response as T;
  }

  private extractPagination(response: any): Pagination | undefined {
    if (response && typeof response === 'object' && response.pagination) {
      return response.pagination as Pagination;
    }
    return undefined;
  }

  config(entityKey: string): EntityConfig {
    const config = ENTITY_CONFIGS[entityKey];
    if (!config) {
      throw new Error(`Entidad no configurada: ${entityKey}`);
    }
    return config;
  }

  list<T = any>(entityKey: string): Observable<T[]> {
    if (environment.useMockData) {
      if (entityKey === 'inventarios') {
        return of(this.clone(this.inventoryReport()) as T[]).pipe(delay(180));
      }
      return of(this.clone(this.table(entityKey)) as T[]).pipe(delay(180));
    }
    return this.http.get<ApiResponse<T[]>>(this.config(entityKey).endpoint).pipe(
      map((res) => res.data as T[]),
      catchError(this.handleError),
    );
  }

  getPaged<T = any>(entityKey: string, page = 1, limit = 20): Observable<{ data: T[]; pagination?: Pagination }> {
    if (environment.useMockData) {
      const all = this.list<T>(entityKey);
      return all.pipe(map((items) => ({ data: items, pagination: { count: items.length, pages: 1 } })));
    }
    const url = `${this.config(entityKey).endpoint}?page=${page}&limit=${limit}`;
    return this.http.get<ApiResponse<T[]>>(url).pipe(
      map((res) => ({ data: res.data as T[], pagination: res.pagination })),
      catchError(this.handleError),
    );
  }

  get<T = any>(entityKey: string, id: number | string): Observable<T> {
    if (environment.useMockData) {
      const config = this.config(entityKey);
      const item = this.table(entityKey).find((row) => String(row[config.idKey]) === String(id));
      return item ? of(this.clone(item) as T).pipe(delay(120)) : throwError(() => new Error('Registro no encontrado'));
    }
    return this.http.get<ApiResponse<T>>(`${this.config(entityKey).endpoint}/${id}`).pipe(
      map((res) => res.data as T),
      catchError(this.handleError),
    );
  }

  create<T = any>(entityKey: string, payload: Partial<T>): Observable<T> {
    if (environment.useMockData) {
      if (entityKey === 'compras') {
        return of(this.clone(this.registerPurchase(payload as any)) as T).pipe(delay(180));
      }
      if (entityKey === 'ventas') {
        return of(this.clone(this.registerSale(payload as any)) as T).pipe(delay(180));
      }
      const config = this.config(entityKey);
      const table = this.table(entityKey);
      const item = { ...payload, [config.idKey]: (payload as any)[config.idKey] ?? this.nextId(entityKey) };
      table.push(item);
      return of(this.clone(item) as T).pipe(delay(180));
    }
    return this.http.post<ApiResponse<T>>(this.config(entityKey).endpoint, payload).pipe(
      map((res) => res.data as T),
      catchError(this.handleError),
    );
  }

  update<T = any>(entityKey: string, id: number | string, payload: Partial<T>): Observable<T> {
    if (environment.useMockData) {
      if (entityKey === 'compras' && (payload as any).detalles) {
        return of(this.clone(this.updatePurchase(Number(id), payload as any)) as T).pipe(delay(180));
      }
      if (entityKey === 'ventas' && (payload as any).detalles) {
        return of(this.clone(this.updateSale(Number(id), payload as any)) as T).pipe(delay(180));
      }
      const config = this.config(entityKey);
      const table = this.table(entityKey);
      const index = table.findIndex((row) => String(row[config.idKey]) === String(id));
      if (index < 0) return throwError(() => new Error('Registro no encontrado'));
      table[index] = { ...table[index], ...payload, [config.idKey]: table[index][config.idKey] };
      return of(this.clone(table[index]) as T).pipe(delay(180));
    }
    return this.http.put<ApiResponse<T>>(`${this.config(entityKey).endpoint}/${id}`, payload).pipe(
      map((res) => res.data as T),
      catchError(this.handleError),
    );
  }

  delete(entityKey: string, id: number | string): Observable<void> {
    if (environment.useMockData) {
      const config = this.config(entityKey);
      this.mockDb[entityKey] = this.table(entityKey).filter((row) => String(row[config.idKey]) !== String(id));
      return of(undefined).pipe(delay(120));
    }
    return this.http.delete<ApiResponse<void>>(`${this.config(entityKey).endpoint}/${id}`).pipe(
      map(() => undefined),
      catchError(this.handleError),
    );
  }

  getInvoicePdf(idVenta: number): Observable<Blob> {
    if (environment.useMockData) {
      return of(new Blob(['Mock PDF content'], { type: 'application/pdf' })).pipe(delay(300));
    }
    return this.http.get(`${this.apiBase}/ventas/ventas/facturas/${idVenta}/pdf`, {
      responseType: 'blob',
    }).pipe(catchError(this.handleError));
  }

  getRevenueReport(params: { fecha?: string; fecha_desde?: string; fecha_hasta?: string; id_sucursal?: number } = {}): Observable<any> {
    if (environment.useMockData) {
      const ventas = this.table('ventas').filter((v) => v.estado === 'REGISTRADA');
      const total = ventas.reduce((s, v) => s + Number(v.total), 0);
      return of({ total_ventas: ventas.length, total_ingresos: total, ventas }).pipe(delay(180));
    }
    const q = new URLSearchParams();
    if (params.fecha) q.set('fecha', params.fecha);
    if (params.fecha_desde) q.set('fecha_desde', params.fecha_desde);
    if (params.fecha_hasta) q.set('fecha_hasta', params.fecha_hasta);
    if (params.id_sucursal) q.set('id_sucursal', String(params.id_sucursal));
    const query = q.toString();
    return this.http.get<ApiResponse<any>>(`${this.apiBase}/ventas/ventas/reportes/ingresos${query ? '?' + query : ''}`).pipe(
      map((res) => res.data),
      catchError(this.handleError),
    );
  }

  getRevenueReportPdf(params: { fecha?: string; fecha_desde?: string; fecha_hasta?: string; id_sucursal?: number } = {}): Observable<Blob> {
    const q = new URLSearchParams();
    if (params.fecha) q.set('fecha', params.fecha);
    if (params.fecha_desde) q.set('fecha_desde', params.fecha_desde);
    if (params.fecha_hasta) q.set('fecha_hasta', params.fecha_hasta);
    if (params.id_sucursal) q.set('id_sucursal', String(params.id_sucursal));
    const query = q.toString();
    return this.http.get(`${this.apiBase}/ventas/ventas/reportes/ingresos/pdf${query ? '?' + query : ''}`, {
      responseType: 'blob',
    }).pipe(catchError(this.handleError));
  }

  getStockReport(params: { id_empresa?: number; id_producto?: number } = {}): Observable<any[]> {
    if (environment.useMockData) {
      return of(this.clone(this.inventoryReport())).pipe(delay(180));
    }
    const q = new URLSearchParams();
    if (params.id_empresa) q.set('id_empresa', String(params.id_empresa));
    if (params.id_producto) q.set('id_producto', String(params.id_producto));
    const query = q.toString();
    return this.http.get<ApiResponse<any[]>>(`${this.apiBase}/inventarios/stock/reporte${query ? '?' + query : ''}`).pipe(
      map((res) => res.data as any[]),
      catchError(this.handleError),
    );
  }

  getStockReportPdf(params: { id_empresa?: number; id_producto?: number } = {}): Observable<Blob> {
    const q = new URLSearchParams();
    if (params.id_empresa) q.set('id_empresa', String(params.id_empresa));
    if (params.id_producto) q.set('id_producto', String(params.id_producto));
    const query = q.toString();
    return this.http.get(`${this.apiBase}/inventarios/stock/reporte/pdf${query ? '?' + query : ''}`, {
      responseType: 'blob',
    }).pipe(catchError(this.handleError));
  }

  getCustomerFidelity(idCliente: number, idSucursal?: number): Observable<any> {
    if (environment.useMockData) {
      const ventas = this.table('ventas').filter((v) => Number(v.id_cliente) === idCliente && v.estado === 'REGISTRADA');
      const total = ventas.reduce((s, v) => s + Number(v.total), 0);
      return of({
        total_compras: ventas.length,
        total_gastado: total,
        ticket_promedio: ventas.length ? total / ventas.length : 0,
        frecuencia_compras: ventas.length > 1 ? 'Cada 7 días' : 'Una sola compra',
        sucursal_preferida: null,
        producto_mas_consumido: null,
        compras_por_sucursal: [],
        ultimas_compras: ventas.slice(0, 10),
      }).pipe(delay(180));
    }
    let url = `${this.apiBase}/ventas/ventas/clientes/${idCliente}/fidelizacion`;
    if (idSucursal) url += `?id_sucursal=${idSucursal}`;
    return this.http.get<ApiResponse<any>>(url).pipe(
      map((res) => res.data),
      catchError(this.handleError),
    );
  }

  getTopCustomers(params: { id_sucursal?: number; limit?: number } = {}): Observable<any[]> {
    if (environment.useMockData) {
      return of(this.clone(this.table('clientes')).slice(0, params.limit || 10)).pipe(delay(180));
    }
    const q = new URLSearchParams();
    if (params.id_sucursal) q.set('id_sucursal', String(params.id_sucursal));
    if (params.limit) q.set('limit', String(params.limit));
    const query = q.toString();
    return this.http.get<ApiResponse<any[]>>(`${this.apiBase}/ventas/ventas/clientes/top${query ? '?' + query : ''}`).pipe(
      map((res) => res.data as any[]),
      catchError(this.handleError),
    );
  }

  initializeStock(payload: { id_sucursal: number; productos: Array<{ id_producto: number; cantidad: number; stock_minimo: number; costo_unitario?: number; precio_venta?: number }> }): Observable<any> {
    if (environment.useMockData) {
      for (const prod of payload.productos) {
        this.adjustStock(payload.id_sucursal, prod.id_producto, prod.cantidad);
      }
      return of({ movimientos_generados: [] }).pipe(delay(180));
    }
    return this.http.post<ApiResponse<any>>(`${this.apiBase}/inventarios/stock/inicializar`, payload).pipe(
      map((res) => res.data),
      catchError(this.handleError),
    );
  }

  transferStock(payload: { id_sucursal_origen: number; id_sucursal_destino: number; productos: Array<{ id_producto: number; cantidad: number }> }): Observable<any> {
    if (environment.useMockData) {
      for (const prod of payload.productos) {
        this.adjustStock(payload.id_sucursal_origen, prod.id_producto, -prod.cantidad);
        this.adjustStock(payload.id_sucursal_destino, prod.id_producto, prod.cantidad);
      }
      return of({ movimientos_generados: [] }).pipe(delay(180));
    }
    return this.http.post<ApiResponse<any>>(`${this.apiBase}/inventarios/stock/transferir`, payload).pipe(
      map((res) => res.data),
      catchError(this.handleError),
    );
  }

  registerMovement(payload: {
    id_sucursal: number;
    id_producto: number;
    tipo_movimiento: 'ENTRADA' | 'SALIDA' | 'AJUSTE';
    origen: string;
    cantidad: number;
    referencia?: string;
    observacion?: string;
  }): Observable<any> {
    if (environment.useMockData) {
      const tipoReal = payload.tipo_movimiento === 'AJUSTE' ? 'ENTRADA' : payload.tipo_movimiento;
      this.registerInventoryMovement(
        payload.id_sucursal, payload.id_producto, payload.cantidad,
        new Date().toISOString().slice(0, 10),
        payload.referencia || '', payload.origen,
        tipoReal, payload.observacion || '',
      );
      return of({ id_movimiento: this.nextId('movimientos') }).pipe(delay(180));
    }
    return this.http.post<ApiResponse<any>>(`${this.apiBase}/inventarios/movimientos`, payload).pipe(
      map((res) => res.data),
      catchError(this.handleError),
    );
  }

  listLotes(params: { id_sucursal?: number; id_producto?: number } = {}): Observable<any[]> {
    const q = new URLSearchParams();
    if (params.id_sucursal) q.set('id_sucursal', String(params.id_sucursal));
    if (params.id_producto) q.set('id_producto', String(params.id_producto));
    const query = q.toString();
    return this.http.get<ApiResponse<any[]>>(`${this.apiBase}/inventarios/lotes${query ? '?' + query : ''}`).pipe(
      map((res) => res.data as any[]),
      catchError(this.handleError),
    );
  }

  createLote(payload: { id_producto: number; id_sucursal: number; cantidad: number; costo_unitario?: number; precio_venta?: number; referencia?: string }): Observable<any> {
    return this.http.post<ApiResponse<any>>(`${this.apiBase}/inventarios/lotes`, payload).pipe(
      map((res) => res.data),
      catchError(this.handleError),
    );
  }

  isMockEnabled(): boolean {
    return environment.useMockData;
  }

  private table(entityKey: string): any[] {
    this.config(entityKey);
    this.mockDb[entityKey] ??= [];
    return this.mockDb[entityKey];
  }

  private registerPurchase(payload: any): any {
    const detalles = (payload.detalles || []).map((detalle: any) => ({
      id_producto: Number(detalle.id_producto),
      cantidad: Number(detalle.cantidad),
      precio_compra: Number(detalle.precio_compra),
      subtotal: Number(detalle.cantidad) * Number(detalle.precio_compra),
    }));

    if (detalles.length === 0) {
      throw new Error('La compra debe tener al menos un producto');
    }

    const compra = {
      id_compra: this.nextId('compras'),
      id_proveedor: Number(payload.id_proveedor),
      id_sucursal: Number(payload.id_sucursal),
      id_usuario: Number(payload.id_usuario),
      fecha_compra: payload.fecha_compra,
      tipo_pago: payload.tipo_pago,
      subtotal: Number(payload.subtotal),
      total: Number(payload.total),
      estado: payload.estado || 'REGISTRADA',
    };

    this.table('compras').push(compra);

    for (const detalle of detalles) {
      this.table('detalle_compras').push({
        id_detalle_compra: this.nextId('detalle_compras'),
        id_compra: compra.id_compra,
        ...detalle,
      });

      this.registerInventoryMovement(compra.id_sucursal, detalle.id_producto, detalle.cantidad, compra.fecha_compra, `COMP-${compra.id_compra}`, 'COMPRA', 'ENTRADA', 'Ingreso por compra');
    }

    if (compra.tipo_pago === 'CREDITO') {
      this.registerProviderDebt(compra);
    }

    return compra;
  }

  private updatePurchase(idCompra: number, payload: any): any {
    const compras = this.table('compras');
    const index = compras.findIndex((item) => Number(item.id_compra) === idCompra);
    if (index < 0) {
      throw new Error('Compra no encontrada');
    }

    const oldCompra = compras[index];
    const oldDetails = this.table('detalle_compras').filter((detalle) => Number(detalle.id_compra) === idCompra);
    for (const detalle of oldDetails) {
      this.adjustStock(Number(oldCompra.id_sucursal), Number(detalle.id_producto), -Number(detalle.cantidad));
    }

    this.mockDb['detalle_compras'] = this.table('detalle_compras').filter((detalle) => Number(detalle.id_compra) !== idCompra);
    this.mockDb['movimientos'] = this.table('movimientos').filter((movimiento) => movimiento.referencia !== `COMP-${idCompra}`);
    this.mockDb['cxp'] = this.table('cxp').filter((cuenta) => Number(cuenta.id_compra) !== idCompra);
    this.mockDb['finanzas_cxp'] = this.table('finanzas_cxp').filter((cuenta) => Number(cuenta.id_compra) !== idCompra);

    const detalles = (payload.detalles || []).map((detalle: any) => ({
      id_producto: Number(detalle.id_producto),
      cantidad: Number(detalle.cantidad),
      precio_compra: Number(detalle.precio_compra),
      subtotal: Number(detalle.cantidad) * Number(detalle.precio_compra),
    }));

    if (detalles.length === 0) {
      throw new Error('La compra debe tener al menos un producto');
    }

    const compra = {
      id_compra: idCompra,
      id_proveedor: Number(payload.id_proveedor),
      id_sucursal: Number(payload.id_sucursal),
      id_usuario: Number(payload.id_usuario),
      fecha_compra: payload.fecha_compra,
      tipo_pago: payload.tipo_pago,
      subtotal: Number(payload.subtotal),
      total: Number(payload.total),
      estado: payload.estado || 'REGISTRADA',
    };

    compras[index] = compra;

    for (const detalle of detalles) {
      this.table('detalle_compras').push({
        id_detalle_compra: this.nextId('detalle_compras'),
        id_compra: compra.id_compra,
        ...detalle,
      });

      this.registerInventoryMovement(compra.id_sucursal, detalle.id_producto, detalle.cantidad, compra.fecha_compra, `COMP-${compra.id_compra}`, 'COMPRA', 'ENTRADA', 'Ingreso por compra');
    }

    if (compra.tipo_pago === 'CREDITO') {
      this.registerProviderDebt(compra);
    }

    return compra;
  }

  private registerSale(payload: any): any {
    const detalles = (payload.carrito || payload.detalles || []).map((detalle: any) => ({
      id_producto: Number(detalle.id_producto),
      cantidad: Number(detalle.cantidad),
      precio_venta: Number(detalle.precio_unitario || detalle.precio_venta),
      subtotal: Number(detalle.cantidad) * Number(detalle.precio_unitario || detalle.precio_venta),
    }));

    if (detalles.length === 0) {
      throw new Error('La venta debe tener al menos un producto');
    }

    const idSucursal = Number(payload.id_sucursal);
    for (const detalle of detalles) {
      this.ensureStockAvailable(idSucursal, detalle.id_producto, detalle.cantidad);
    }

    const subtotal = detalles.reduce((s: number, d: any) => s + d.subtotal, 0);
    const descuento = Number(payload.descuento || 0);
    const total = subtotal - descuento;

    const venta = {
      id_venta: this.nextId('ventas'),
      id_cliente: payload.id_cliente ? Number(payload.id_cliente) : null,
      id_sucursal: idSucursal,
      id_usuario: Number(payload.id_usuario),
      fecha_venta: new Date().toISOString().slice(0, 10),
      tipo_pago: payload.tipo_pago,
      subtotal,
      descuento,
      total,
      estado: 'REGISTRADA',
    };

    this.table('ventas').push(venta);

    for (const detalle of detalles) {
      this.table('detalle_ventas').push({
        id_detalle_venta: this.nextId('detalle_ventas'),
        id_venta: venta.id_venta,
        id_producto: detalle.id_producto,
        cantidad: detalle.cantidad,
        precio_venta: detalle.precio_venta,
        subtotal: detalle.subtotal,
      });

      this.registerInventoryMovement(venta.id_sucursal, detalle.id_producto, detalle.cantidad, venta.fecha_venta, `VENT-${venta.id_venta}`, 'VENTA', 'SALIDA', 'Salida por venta');
    }

    if (venta.tipo_pago === 'CREDITO') {
      this.registerCustomerDebt(venta);
    }

    this.table('facturas').push({
      id_factura: this.nextId('facturas'),
      id_venta: venta.id_venta,
      numero_factura: `F-${String(this.table('facturas').length + 1).padStart(4, '0')}`,
      fecha_emision: new Date().toISOString().slice(0, 10),
      nit_cliente: payload.nit_cliente || 'S/N',
      razon_social_cliente: payload.razon_social_cliente || 'Consumidor Final',
      subtotal,
      impuesto: Number((total * 0.13).toFixed(2)),
      total,
      estado: 'EMITIDA',
    });

    return { id_venta: venta.id_venta, numero_factura: `F-${String(this.table('facturas').length).padStart(4, '0')}` };
  }

  private updateSale(idVenta: number, payload: any): any {
    const ventas = this.table('ventas');
    const index = ventas.findIndex((item) => Number(item.id_venta) === idVenta);
    if (index < 0) {
      throw new Error('Venta no encontrada');
    }

    const oldVenta = ventas[index];
    const oldDetails = this.table('detalle_ventas').filter((detalle) => Number(detalle.id_venta) === idVenta);
    for (const detalle of oldDetails) {
      this.adjustStock(Number(oldVenta.id_sucursal), Number(detalle.id_producto), Number(detalle.cantidad));
    }

    const detalles = (payload.detalles || []).map((detalle: any) => ({
      id_producto: Number(detalle.id_producto),
      cantidad: Number(detalle.cantidad),
      precio_venta: Number(detalle.precio_venta),
      subtotal: Number(detalle.cantidad) * Number(detalle.precio_venta),
    }));

    if (detalles.length === 0) {
      throw new Error('La venta debe tener al menos un producto');
    }

    const idSucursal = Number(payload.id_sucursal);
    try {
      for (const detalle of detalles) {
        this.ensureStockAvailable(idSucursal, detalle.id_producto, detalle.cantidad);
      }
    } catch (error) {
      for (const detalle of oldDetails) {
        this.adjustStock(Number(oldVenta.id_sucursal), Number(detalle.id_producto), -Number(detalle.cantidad));
      }
      throw error;
    }

    this.mockDb['detalle_ventas'] = this.table('detalle_ventas').filter((detalle) => Number(detalle.id_venta) !== idVenta);
    this.mockDb['movimientos'] = this.table('movimientos').filter((movimiento) => movimiento.referencia !== `VENT-${idVenta}`);
    this.mockDb['cxc'] = this.table('cxc').filter((cuenta) => Number(cuenta.id_venta) !== idVenta);

    const venta = {
      id_venta: idVenta,
      id_cliente: payload.id_cliente ? Number(payload.id_cliente) : null,
      id_sucursal: idSucursal,
      id_usuario: Number(payload.id_usuario),
      fecha_venta: payload.fecha_venta,
      tipo_pago: payload.tipo_pago,
      subtotal: Number(payload.subtotal),
      descuento: Number(payload.descuento || 0),
      total: Number(payload.total),
      estado: payload.estado || 'REGISTRADA',
    };

    ventas[index] = venta;

    for (const detalle of detalles) {
      this.table('detalle_ventas').push({
        id_detalle_venta: this.nextId('detalle_ventas'),
        id_venta: venta.id_venta,
        ...detalle,
      });

      this.registerInventoryMovement(venta.id_sucursal, detalle.id_producto, detalle.cantidad, venta.fecha_venta, `VENT-${venta.id_venta}`, 'VENTA', 'SALIDA', 'Salida por venta');
    }

    if (venta.tipo_pago === 'CREDITO') {
      this.registerCustomerDebt(venta);
    }

    return venta;
  }

  private registerInventoryMovement(idSucursal: number, idProducto: number, cantidad: number, fecha: string, referencia: string, origen: string, tipo: 'ENTRADA' | 'SALIDA'): void;
  private registerInventoryMovement(idSucursal: number, idProducto: number, cantidad: number, fecha: string, referencia: string, origen: string, tipo: 'ENTRADA' | 'SALIDA', observacion: string): void;
  private registerInventoryMovement(idSucursal: number, idProducto: number, cantidad: number, fecha: string, referencia: string, origen: string, tipo: 'ENTRADA' | 'SALIDA', observacion = ''): void {
    this.adjustStock(idSucursal, idProducto, tipo === 'ENTRADA' ? cantidad : -cantidad);

    this.table('movimientos').push({
      id_movimiento: this.nextId('movimientos'),
      id_sucursal: idSucursal,
      id_producto: idProducto,
      tipo_movimiento: tipo,
      origen,
      cantidad,
      fecha_movimiento: fecha,
      referencia,
      observacion,
    });
  }

  private ensureStockAvailable(idSucursal: number, idProducto: number, cantidad: number): void {
    const inventario = this.table('inventarios').find((item) => Number(item.id_sucursal) === idSucursal && Number(item.id_producto) === idProducto);
    const stockActual = Number(inventario?.stock_actual || 0);
    if (stockActual < cantidad) {
      const producto = this.table('productos').find((item) => Number(item.id_producto) === idProducto);
      throw new Error(`Stock insuficiente para ${producto?.nombre || 'producto'} en la sucursal seleccionada. Disponible: ${stockActual}.`);
    }
  }

  private inventoryReport(): any[] {
    return this.table('inventarios').map((inventario) => {
      const movimientos = this.table('movimientos').filter((movimiento) =>
        Number(movimiento.id_sucursal) === Number(inventario.id_sucursal) &&
        Number(movimiento.id_producto) === Number(inventario.id_producto),
      );

      const totalCompras = movimientos
        .filter((movimiento) => movimiento.origen === 'COMPRA' && movimiento.tipo_movimiento === 'ENTRADA')
        .reduce((sum, movimiento) => sum + Number(movimiento.cantidad || 0), 0);
      const totalVentas = movimientos
        .filter((movimiento) => movimiento.origen === 'VENTA' && movimiento.tipo_movimiento === 'SALIDA')
        .reduce((sum, movimiento) => sum + Number(movimiento.cantidad || 0), 0);

      return {
        ...inventario,
        total_compras: totalCompras,
        total_ventas: totalVentas,
      };
    });
  }

  private adjustStock(idSucursal: number, idProducto: number, delta: number): void {
    const inventarios = this.table('inventarios');
    const inventario = inventarios.find((item) => Number(item.id_sucursal) === idSucursal && Number(item.id_producto) === idProducto);

    if (inventario) {
      inventario.stock_actual = Number(inventario.stock_actual) + delta;
      return;
    }

    inventarios.push({
      id_inventario: this.nextId('inventarios'),
      id_sucursal: idSucursal,
      id_producto: idProducto,
      stock_actual: delta,
      stock_minimo: 0,
    });
  }

  private registerProviderDebt(compra: any): void {
    const debt = {
      id_cxp: this.nextId('cxp'),
      id_compra: compra.id_compra,
      id_proveedor: compra.id_proveedor,
      monto_total: compra.total,
      monto_pagado: 0,
      saldo: compra.total,
      fecha_registro: compra.fecha_compra,
      fecha_vencimiento: '',
      estado: 'PENDIENTE',
    };

    this.table('cxp').push(debt);
    this.table('finanzas_cxp').push({ ...debt });
  }

  private registerCustomerDebt(venta: any): void {
    const debt = {
      id_cxc: this.nextId('cxc'),
      id_venta: venta.id_venta,
      id_cliente: venta.id_cliente,
      monto_total: venta.total,
      monto_cobrado: 0,
      saldo: venta.total,
      fecha_registro: venta.fecha_venta,
      fecha_vencimiento: '',
      estado: 'PENDIENTE',
    };

    this.table('cxc').push(debt);
  }

  private nextId(entityKey: string): number {
    const config = this.config(entityKey);
    return Math.max(0, ...this.table(entityKey).map((row) => Number(row[config.idKey]) || 0)) + 1;
  }

  private clone<T>(value: T): T {
    return structuredClone(value);
  }

  private handleError(error: unknown) {
    console.error(error);
    return throwError(() => error);
  }
}
