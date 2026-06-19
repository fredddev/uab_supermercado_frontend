import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { EntityApiService } from '../../../core/services/entity-api.service';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';

@Component({
  selector: 'app-customer-fidelity',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatCardModule, MatIconModule, LoadingComponent],
  templateUrl: './customer-fidelity.component.html',
  styleUrl: './customer-fidelity.component.scss',
})
export class CustomerFidelityComponent implements OnInit {
  cliente: any = null;
  stats: any = null;
  loading = true;
  error = '';

  constructor(private route: ActivatedRoute, private api: EntityApiService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.api.get('clientes', id).subscribe({
      next: (cliente) => {
        this.cliente = cliente;
        this.api.getCustomerFidelity(id).subscribe({
          next: (stats) => {
            this.stats = stats;
            this.loading = false;
          },
          error: (err) => {
            this.error = err.message || 'Error al cargar estadísticas';
            this.loading = false;
          },
        });
      },
      error: (err) => {
        this.error = err.message || 'Cliente no encontrado';
        this.loading = false;
      },
    });
  }
}
