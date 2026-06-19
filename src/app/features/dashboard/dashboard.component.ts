import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { EntityApiService } from '../../core/services/entity-api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  cards = [
    { label: 'Total productos', icon: 'inventory_2', value: 0 },
    { label: 'Total ventas', icon: 'point_of_sale', value: 0 },
    { label: 'Total compras', icon: 'shopping_cart', value: 0 },
    { label: 'Stock bajo', icon: 'warning', value: 0 },
    { label: 'Cuentas por cobrar pendientes', icon: 'request_quote', value: 0 },
    { label: 'Cuentas por pagar pendientes', icon: 'payments', value: 0 },
    { label: 'Ingresos del dia', icon: 'trending_up', value: 'Bs 0' },
  ];

  constructor(private api: EntityApiService) {}

  ngOnInit(): void {
    const today = new Date().toISOString().slice(0, 10);
    forkJoin({
      productos: this.safeList('productos'),
      ventas: this.safeList('ventas'),
      compras: this.safeList('compras'),
      inventarios: this.safeList('inventarios'),
      cxc: this.safeList('cxc'),
      cxp: this.safeList('cxp'),
      ingresos: this.api.getRevenueReport({ fecha: today }).pipe(catchError(() => of({ total_ingresos: 0 }))),
    }).subscribe(({ productos, ventas, compras, inventarios, cxc, cxp, ingresos }) => {
      this.cards[0].value = productos.length;
      this.cards[1].value = ventas.length;
      this.cards[2].value = compras.length;
      this.cards[3].value = inventarios.filter((item: any) => Number(item.stock_actual) <= Number(item.stock_minimo)).length;
      this.cards[4].value = cxc.filter((item: any) => item.estado !== 'PAGADA' && Number(item.saldo) > 0).length;
      this.cards[5].value = cxp.filter((item: any) => item.estado !== 'PAGADA' && Number(item.saldo) > 0).length;
      this.cards[6].value = `Bs ${Number(ingresos.total_ingresos || 0).toFixed(2)}`;
    });
  }

  private safeList(entity: string) {
    return this.api.list(entity).pipe(catchError(() => of([])));
  }
}
