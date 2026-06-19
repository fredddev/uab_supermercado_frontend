export type MockDatabase = Record<string, any[]>;

export const MOCK_DATA: MockDatabase = {
  empresas: [
    { id_empresa: 1, nombre: 'Supermercado UAB', nit: '1020304012', direccion: 'Av. Principal 123', telefono: '3330000', email: 'info@uab.test', estado: 'ACTIVO' },
  ],
  sucursales: [
    { id_sucursal: 1, id_empresa: 1, nombre: 'Sucursal Central', direccion: 'Av. Principal 123', ciudad: 'Santa Cruz', estado: 'ACTIVO' },
    { id_sucursal: 2, id_empresa: 1, nombre: 'Sucursal Norte', direccion: 'Av. Banzer km 6', ciudad: 'Santa Cruz', estado: 'ACTIVO' }
  ],
  cargos: [
    { id_cargo: 1, nombre: 'Administrador' },
    { id_cargo: 2, nombre: 'Cajero' },
    { id_cargo: 3, nombre: 'Encargado de almacen' }
  ],
  empleados: [
    { id_empleado: 1, id_sucursal: 1, id_cargo: 1, nombres: 'Ana', apellidos: 'Rivera', ci: '7894561', telefono: '70000001', email: 'ana@demo.com', fecha_ingreso: '2026-01-10', estado: 'ACTIVO' },
    { id_empleado: 2, id_sucursal: 1, id_cargo: 2, nombres: 'Luis', apellidos: 'Mendez', ci: '6543210', telefono: '70000002', email: 'luis@demo.com', fecha_ingreso: '2026-02-15', estado: 'ACTIVO' }
  ],
  usuarios: [
    { id_usuario: 1, id_empleado: 1, username: 'admin', password_hash: 'demo', rol: 'ADMIN', estado: 'ACTIVO' },
    { id_usuario: 2, id_empleado: 2, username: 'caja1', password_hash: 'demo', rol: 'CAJERO', estado: 'ACTIVO' }
  ],
  categorias: [
    { id_categoria: 1, nombre: 'Bebidas' },
    { id_categoria: 2, nombre: 'Abarrotes' },
    { id_categoria: 3, nombre: 'Limpieza' }
  ],
  unidades: [
    { id_unidad: 1, nombre: 'Unidad', abreviatura: 'u' },
    { id_unidad: 2, nombre: 'Kilogramo', abreviatura: 'kg' },
    { id_unidad: 3, nombre: 'Litro', abreviatura: 'lt' }
  ],
  productos: [
    { id_producto: 1, id_categoria: 1, id_unidad: 3, codigo: 'BEB-001', nombre: 'Agua mineral 2L', descripcion: 'Botella de agua sin gas', costo: 5, precio_venta: 8.5, estado: 'ACTIVO' },
    { id_producto: 2, id_categoria: 2, id_unidad: 2, codigo: 'ABA-001', nombre: 'Arroz superior', descripcion: 'Arroz por kilo', costo: 5.5, precio_venta: 7, estado: 'ACTIVO' },
    { id_producto: 3, id_categoria: 3, id_unidad: 1, codigo: 'LIM-001', nombre: 'Detergente 500g', descripcion: 'Detergente en polvo', costo: 8, precio_venta: 12, estado: 'ACTIVO' }
  ],
  inventarios: [
    { id_inventario: 1, id_sucursal: 1, id_producto: 1, stock_actual: 50, stock_minimo: 10 },
    { id_inventario: 2, id_sucursal: 1, id_producto: 2, stock_actual: 46, stock_minimo: 12 },
    { id_inventario: 3, id_sucursal: 1, id_producto: 3, stock_actual: 17, stock_minimo: 8 }
  ],
  movimientos: [
    { id_movimiento: 1, id_sucursal: 1, id_producto: 1, tipo_movimiento: 'ENTRADA', origen: 'COMPRA', cantidad: 50, fecha_movimiento: '2026-06-01', referencia: 'COMP-001', observacion: 'Ingreso inicial' },
    { id_movimiento: 2, id_sucursal: 1, id_producto: 2, tipo_movimiento: 'ENTRADA', origen: 'COMPRA', cantidad: 50, fecha_movimiento: '2026-06-02', referencia: 'COMP-001', observacion: 'Ingreso por compra' },
    { id_movimiento: 3, id_sucursal: 1, id_producto: 2, tipo_movimiento: 'SALIDA', origen: 'VENTA', cantidad: 4, fecha_movimiento: '2026-06-05', referencia: 'VENT-000', observacion: 'Venta mostrador' },
    { id_movimiento: 4, id_sucursal: 1, id_producto: 3, tipo_movimiento: 'SALIDA', origen: 'VENTA', cantidad: 5, fecha_movimiento: '2026-06-06', referencia: 'VENT-001', observacion: 'Salida por venta' }
  ],
  proveedores: [
    { id_proveedor: 1, razon_social: 'Distribuidora Oriente SRL', nit: '10203040', telefono: '3330001', email: 'ventas@oriente.test', direccion: 'Parque industrial', estado: 'ACTIVO' },
    { id_proveedor: 2, razon_social: 'Mayorista Andina', nit: '99887766', telefono: '3330002', email: 'contacto@andina.test', direccion: 'Av. Mutualista', estado: 'ACTIVO' }
  ],
  compras: [
    { id_compra: 1, id_proveedor: 1, id_sucursal: 1, id_usuario: 1, fecha_compra: '2026-06-02', tipo_pago: 'CREDITO', subtotal: 350, total: 350, estado: 'REGISTRADA' }
  ],
  detalle_compras: [
    { id_detalle_compra: 1, id_compra: 1, id_producto: 2, cantidad: 50, precio_compra: 7, subtotal: 350 }
  ],
  cxp: [
    { id_cxp: 1, id_compra: 1, id_proveedor: 1, monto_total: 350, monto_pagado: 100, saldo: 250, fecha_registro: '2026-06-02', fecha_vencimiento: '2026-07-02', estado: 'PENDIENTE' }
  ],
  pagos_proveedor: [
    { id_pago_proveedor: 1, id_cxp: 1, fecha_pago: '2026-06-10', monto: 100, metodo_pago: 'TRANSFERENCIA', observacion: 'Pago parcial' }
  ],
  clientes: [
    { id_cliente: 1, nombres: 'Carlos', apellidos: 'Rojas', nit_ci: '4567891', telefono: '71000001', email: 'carlos@test.com', direccion: 'Barrio Centro', estado: 'ACTIVO' },
    { id_cliente: 2, nombres: 'Maria', apellidos: 'Suarez', nit_ci: '9876543', telefono: '71000002', email: 'maria@test.com', direccion: 'Zona Norte', estado: 'ACTIVO' }
  ],
  ventas: [
    { id_venta: 1, id_cliente: 1, id_sucursal: 1, id_usuario: 2, fecha_venta: '2026-06-06', tipo_pago: 'CREDITO', subtotal: 60, descuento: 0, total: 60, estado: 'REGISTRADA' }
  ],
  detalle_ventas: [
    { id_detalle_venta: 1, id_venta: 1, id_producto: 3, cantidad: 5, precio_venta: 12, subtotal: 60 }
  ],
  cxc: [
    { id_cxc: 1, id_venta: 1, id_cliente: 1, monto_total: 60, monto_cobrado: 20, saldo: 40, fecha_registro: '2026-06-06', fecha_vencimiento: '2026-07-06', estado: 'PENDIENTE' }
  ],
  pagos_cliente: [
    { id_pago_cliente: 1, id_cxc: 1, fecha_pago: '2026-06-08', monto: 20, metodo_pago: 'EFECTIVO', observacion: 'Pago inicial' }
  ],
  finanzas_cxp: [
    { id_cxp: 1, id_compra: 1, id_proveedor: 1, monto_total: 350, monto_pagado: 100, saldo: 250, fecha_registro: '2026-06-02', fecha_vencimiento: '2026-07-02', estado: 'PENDIENTE' }
  ],
  finanzas_pagos_proveedor: [
    { id_pago_proveedor: 1, id_cxp: 1, fecha_pago: '2026-06-10', monto: 100, metodo_pago: 'TRANSFERENCIA', observacion: 'Pago parcial' }
  ],
  facturas: [
    { id_factura: 1, id_venta: 1, numero_factura: 'F-0001', fecha_emision: '2026-06-06', nit_cliente: '4567891', razon_social_cliente: 'Carlos Rojas', subtotal: 60, impuesto: 7.8, total: 67.8, estado: 'EMITIDA' }
  ],
  detalle_facturas: [
    { id_detalle_factura: 1, id_factura: 1, id_producto: 3, descripcion: 'Detergente 500g', cantidad: 5, precio_unitario: 12, subtotal: 60 }
  ]
};
