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
  selector: 'app-stock-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ErrorMessageComponent, LoadingComponent],
  templateUrl: './stock-report.component.html',
  styleUrl: './stock-report.component.scss',
})
export class StockReportComponent implements OnInit {
  empresas: any[] = [];
  productos: any[] = [];
  report: any[] = [];
  loading = false;
  error = '';

  form = this.fb.group({
    id_empresa: [''],
    id_producto: [''],
  });

  constructor(private fb: FormBuilder, private api: EntityApiService) {}

  ngOnInit(): void {
    this.api.list('empresas').subscribe({ next: (d) => this.empresas = d, error: () => {} });
    this.api.list('productos').subscribe({ next: (d) => this.productos = d, error: () => {} });
  }

  loadReport(): void {
    this.loading = true;
    this.error = '';
    const raw = this.form.getRawValue();
    const params: any = {};
    if (raw.id_empresa) params.id_empresa = Number(raw.id_empresa);
    if (raw.id_producto) params.id_producto = Number(raw.id_producto);
    this.api.getStockReport(params).subscribe({
      next: (data) => {
        this.report = data || [];
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message || 'Error al generar reporte';
        this.loading = false;
      },
    });
  }

  downloadPdf(): void {
    const raw = this.form.getRawValue();
    const params: any = {};
    if (raw.id_empresa) params.id_empresa = Number(raw.id_empresa);
    if (raw.id_producto) params.id_producto = Number(raw.id_producto);
    this.api.getStockReportPdf(params).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    });
  }

  productoNombre(id: number): string {
    return this.productos.find((p) => Number(p.id_producto) === Number(id))?.nombre || String(id);
  }

  totalStock(): number {
    return this.report.reduce((s, r) => s + Number(r.stock_actual || 0), 0);
  }
}
