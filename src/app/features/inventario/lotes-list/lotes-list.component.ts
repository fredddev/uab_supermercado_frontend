import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { EntityApiService } from '../../../core/services/entity-api.service';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';

@Component({
  selector: 'app-lotes-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTableModule, ErrorMessageComponent, LoadingComponent],
  templateUrl: './lotes-list.component.html',
  styleUrl: './lotes-list.component.scss',
})
export class LotesListComponent implements OnInit {
  sucursales: any[] = [];
  productos: any[] = [];
  lotes: any[] = [];
  loading = false;
  error = '';
  displayedColumns = ['id_lote', 'producto', 'sucursal', 'cantidad', 'costo_unitario', 'precio_venta', 'origen', 'fecha_ingreso'];

  form = this.fb.group({
    id_sucursal: [''],
    id_producto: [''],
  });

  constructor(private fb: FormBuilder, private api: EntityApiService) {}

  ngOnInit(): void {
    forkJoin({
      sucursales: this.api.list('sucursales'),
      productos: this.api.list('productos'),
    }).subscribe({
      next: (data) => {
        Object.assign(this, data);
        this.loadLotes();
      },
      error: (err) => this.error = err.message || 'No se pudieron cargar los datos',
    });
  }

  loadLotes(): void {
    this.loading = true;
    this.error = '';
    const raw = this.form.getRawValue();
    const params: any = {};
    if (raw.id_sucursal) params.id_sucursal = Number(raw.id_sucursal);
    if (raw.id_producto) params.id_producto = Number(raw.id_producto);
    this.api.listLotes(params).subscribe({
      next: (data) => {
        this.lotes = data || [];
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message || 'Error al cargar lotes';
        this.loading = false;
      },
    });
  }

  productoNombre(id: number): string {
    return this.productos.find((p) => Number(p.id_producto) === Number(id))?.nombre || String(id);
  }

  sucursalNombre(id: number): string {
    return this.sucursales.find((s) => Number(s.id_sucursal) === Number(id))?.nombre || String(id);
  }
}
