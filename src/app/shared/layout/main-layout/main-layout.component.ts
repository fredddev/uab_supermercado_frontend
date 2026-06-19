import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Observable, map, shareReplay } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatIconModule, MatListModule, MatButtonModule],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {
  isMobile = false;
  isMobile$: Observable<boolean> = this.breakpointObserver.observe('(max-width: 840px)').pipe(
    map((result) => result.matches),
    shareReplay(1)
  );

  nav = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    { label: 'Organizacion', icon: 'business', route: '/organizacion' },
    { label: 'Catalogo', icon: 'inventory_2', route: '/catalogo' },
    { label: 'Inventario', icon: 'warehouse', route: '/inventario/inventarios' },
    { label: 'Stock inicial', icon: 'add_circle', route: '/inventario/inicializar' },
    { label: 'Transferencias', icon: 'swap_horiz', route: '/inventario/transferir' },
    { label: 'Compras', icon: 'shopping_cart', route: '/compras' },
    { label: 'Ventas', icon: 'point_of_sale', route: '/ventas' },
    { label: 'Ingresos', icon: 'analytics', route: '/ventas/reportes/ingresos' },
    { label: 'Lotes', icon: 'inbox', route: '/inventario/lotes' },
    { label: 'Stock x empresa', icon: 'summarize', route: '/inventario/reporte-stock' },
    { label: 'Finanzas', icon: 'payments', route: '/finanzas' }
  ];

  constructor(private breakpointObserver: BreakpointObserver) {
    this.isMobile$.subscribe((isMobile) => this.isMobile = isMobile);
  }
}
