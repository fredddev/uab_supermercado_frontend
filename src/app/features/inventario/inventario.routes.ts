import { Routes } from '@angular/router';
import { FEATURE_ENTITIES } from '../../core/config/entity-config';
import { entityRoutes } from '../../core/config/feature-routes';
import { EntityCrudComponent } from '../../shared/components/entity-crud/entity-crud.component';
import { StockInitComponent } from './stock-init/stock-init.component';
import { StockTransferComponent } from './stock-transfer/stock-transfer.component';
import { StockReportComponent } from './stock-report/stock-report.component';
import { LotesListComponent } from './lotes-list/lotes-list.component';
import { LoteFormComponent } from './lote-form/lote-form.component';

export default [
  { path: '', pathMatch: 'full', redirectTo: 'inventarios' },
  { path: 'inicializar', component: StockInitComponent },
  { path: 'transferir', component: StockTransferComponent },
  { path: 'reporte-stock', component: StockReportComponent },
  { path: 'lotes', component: LotesListComponent },
  { path: 'lotes/nuevo', component: LoteFormComponent },
  ...entityRoutes(FEATURE_ENTITIES.inventario),
  { path: 'kardex', component: EntityCrudComponent, data: { entity: 'movimientos', mode: 'list' } }
] satisfies Routes;
