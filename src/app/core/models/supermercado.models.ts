export interface ApiResponse<T> {
  code: number;
  data: T;
  message: string;
  pagination?: Pagination;
}

export interface Pagination {
  count: number;
  pages: number;
}

export interface Empresa { id_empresa: number; nombre: string; nit: string; direccion?: string; telefono?: string; email?: string; estado?: string; }
export interface Sucursal { id_sucursal: number; id_empresa?: number; nombre: string; direccion: string; ciudad: string; estado: string; }
export interface Cargo { id_cargo: number; nombre: string; }
export interface Empleado { id_empleado: number; id_sucursal: number; id_cargo: number; nombres: string; apellidos: string; ci: string; telefono: string; email: string; fecha_ingreso: string; estado: string; }
export interface Usuario { id_usuario: number; id_empleado: number; username: string; password_hash: string; rol: string; estado: string; }
export interface Cliente { id_cliente: number; nombres: string; apellidos: string; nit_ci: string; telefono: string; email: string; direccion: string; estado: string; }
export interface Proveedor { id_proveedor: number; razon_social: string; nit: string; telefono: string; email: string; direccion: string; estado: string; }
export interface Categoria { id_categoria: number; nombre: string; }
export interface UnidadMedida { id_unidad: number; nombre: string; abreviatura: string; }
export interface Producto { id_producto: number; id_categoria: number; id_unidad: number; codigo: string; nombre: string; descripcion: string; costo: number; precio_venta: number; estado: string; }
export interface Inventario { id_inventario: number; id_sucursal: number; id_producto: number; stock_actual: number; stock_minimo: number; }
export interface MovimientoInventario { id_movimiento: number; id_sucursal: number; id_producto: number; tipo_movimiento: string; origen: string; cantidad: number; fecha_movimiento: string; referencia: string; observacion: string; }
export interface Compra { id_compra: number; id_proveedor: number; id_sucursal: number; id_usuario: number; fecha_compra: string; tipo_pago: string; subtotal: number; total: number; estado: string; detalles?: DetalleCompra[]; cuenta_por_pagar?: CuentaPorPagar; }
export interface DetalleCompra { id_detalle_compra: number; id_compra: number; id_producto: number; cantidad: number; precio_compra: number; subtotal: number; }
export interface CuentaPorPagar { id_cxp: number; id_compra: number; id_proveedor: number; monto_total: number; monto_pagado: number; saldo: number; fecha_registro: string; fecha_vencimiento: string; estado: string; }
export interface PagoProveedor { id_pago_proveedor: number; id_cxp: number; fecha_pago: string; monto: number; metodo_pago: string; observacion: string; }
export interface Venta { id_venta: number; id_cliente?: number; id_sucursal: number; id_usuario: number; fecha_venta: string; tipo_pago: string; subtotal: number; descuento: number; total: number; estado: string; detalle_ventas?: DetalleVenta[]; detalle_factura?: DetalleFactura[]; factura?: Factura; }
export interface DetalleVenta { id_detalle_venta: number; id_venta: number; id_producto: number; cantidad: number; precio_venta: number; subtotal: number; }
export interface CuentaPorCobrar { id_cxc: number; id_venta: number; id_cliente: number; monto_total: number; monto_cobrado: number; saldo: number; fecha_registro: string; fecha_vencimiento: string; estado: string; }
export interface PagoCliente { id_pago_cliente: number; id_cxc: number; fecha_pago: string; monto: number; metodo_pago: string; observacion: string; }
export interface Factura { id_factura: number; id_venta: number; numero_factura: string; fecha_emision: string; nit_cliente: string; razon_social_cliente: string; subtotal: number; impuesto: number; total: number; estado: string; }
export interface DetalleFactura { id_detalle_factura: number; id_factura: number; id_producto: number; descripcion: string; cantidad: number; precio_unitario: number; subtotal: number; }
export interface ProductoLote { id_lote: number; id_producto: number; id_sucursal: number; cantidad: number; costo_unitario: number; precio_venta: number; origen: string; referencia: string; fecha_ingreso: string; }
