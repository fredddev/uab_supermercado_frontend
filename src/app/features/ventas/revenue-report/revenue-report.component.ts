import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { EntityApiService } from '../../../core/services/entity-api.service';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';

@Component({
  selector: 'app-revenue-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ErrorMessageComponent, LoadingComponent],
  templateUrl: './revenue-report.component.html',
  styleUrl: './revenue-report.component.scss',
})
export class RevenueReportComponent implements OnInit {
  sucursales: any[] = [];
  report: any = null;
  loading = false;
  error = '';

  form = this.fb.group({
    tipo: ['dia'],
    fecha: [new Date().toISOString().slice(0, 10)],
    fecha_desde: [''],
    fecha_hasta: [''],
    id_sucursal: [''],
  });

  constructor(private fb: FormBuilder, private api: EntityApiService) {}

  ngOnInit(): void {
    this.api.list('sucursales').subscribe({
      next: (data) => this.sucursales = data,
      error: () => {},
    });
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.error = '';
    const raw = this.form.getRawValue();
    const params: any = {};

    if (raw.tipo === 'dia' && raw.fecha) {
      params.fecha = raw.fecha;
    } else if (raw.tipo === 'rango' && raw.fecha_desde && raw.fecha_hasta) {
      params.fecha_desde = raw.fecha_desde;
      params.fecha_hasta = raw.fecha_hasta;
    }

    if (raw.id_sucursal) params.id_sucursal = Number(raw.id_sucursal);

    this.api.getRevenueReport(params).subscribe({
      next: (data) => {
        this.report = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message || 'Error al generar reporte';
        this.loading = false;
      },
    });
  }

  get sucursalEntries(): { nombre: string; total: number; cantidad: number }[] {
    if (!this.report?.sucursales) return [];
    return Object.values(this.report.sucursales) as any;
  }

  downloadPdf(): void {
    const raw = this.form.getRawValue();
    const params: any = {};
    if (raw.tipo === 'dia' && raw.fecha) params.fecha = raw.fecha;
    else if (raw.tipo === 'rango' && raw.fecha_desde && raw.fecha_hasta) {
      params.fecha_desde = raw.fecha_desde;
      params.fecha_hasta = raw.fecha_hasta;
    }
    if (raw.id_sucursal) params.id_sucursal = Number(raw.id_sucursal);
    this.api.getRevenueReportPdf(params).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    });
  }
}
