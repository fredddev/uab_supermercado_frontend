import { Routes } from '@angular/router';
import { FEATURE_ENTITIES } from '../../core/config/entity-config';
import { entityRoutes } from '../../core/config/feature-routes';
import { VentaDetailComponent } from './venta-detail/venta-detail.component';
import { VentaFormComponent } from './venta-form/venta-form.component';
import { CustomerFidelityComponent } from './customer-fidelity/customer-fidelity.component';
import { RevenueReportComponent } from './revenue-report/revenue-report.component';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'ventas' },
  { path: 'ventas/nuevo', component: VentaFormComponent },
  {
    path: 'ventas/:id',
    component: VentaDetailComponent,
    data: { mode: 'detail' },
  },
  {
    path: 'ventas/:id/editar',
    component: VentaDetailComponent,
    data: { mode: 'edit' },
  },
  { path: 'clientes/:id/fidelizacion', component: CustomerFidelityComponent },
  { path: 'reportes/ingresos', component: RevenueReportComponent },
  ...entityRoutes(FEATURE_ENTITIES.ventas),
] satisfies Routes;
