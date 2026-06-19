import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { EntityApiService } from '../../../core/services/entity-api.service';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

@Component({
  selector: 'app-stock-init',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ErrorMessageComponent],
  templateUrl: './stock-init.component.html',
  styleUrl: './stock-init.component.scss',
})
export class StockInitComponent implements OnInit {
  sucursales: any[] = [];
  productos: any[] = [];
  error = '';
  saving = false;
  success = false;

  form = this.fb.group({
    id_sucursal: ['', Validators.required],
    productos: this.fb.array([]),
  });

  constructor(private fb: FormBuilder, private api: EntityApiService, private router: Router) {}

  get productosArray(): FormArray { return this.form.get('productos') as FormArray; }

  ngOnInit(): void {
    forkJoin({
      sucursales: this.api.list('sucursales'),
      productos: this.api.list('productos'),
    }).subscribe({
      next: (data) => {
        Object.assign(this, data);
        this.addProducto();
      },
      error: (err) => this.error = err.message || 'No se pudieron cargar los datos',
    });
  }

  addProducto(): void {
    const group = this.fb.group({
      id_producto: ['', Validators.required],
      cantidad: [0, [Validators.required, Validators.min(1)]],
      stock_minimo: [0, [Validators.required, Validators.min(0)]],
      costo_unitario: [0, [Validators.min(0)]],
      precio_venta: [0, [Validators.min(0)]],
    });
    this.productosArray.push(group);
  }

  removeProducto(index: number): void {
    this.productosArray.removeAt(index);
  }

  submit(): void {
    if (this.form.invalid || this.productosArray.length === 0) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.error = '';
    const raw = this.form.getRawValue();
    const payload = {
      id_sucursal: Number(raw.id_sucursal),
      productos: raw.productos.map((p: any) => ({
        id_producto: Number(p.id_producto),
        cantidad: Number(p.cantidad),
        stock_minimo: Number(p.stock_minimo),
        ...(p.costo_unitario ? { costo_unitario: Number(p.costo_unitario) } : {}),
        ...(p.precio_venta ? { precio_venta: Number(p.precio_venta) } : {}),
      })),
    };
    this.api.initializeStock(payload).subscribe({
      next: () => {
        this.success = true;
        this.saving = false;
      },
      error: (err) => {
        this.saving = false;
        this.error = err.message || 'No se pudo inicializar el stock';
      },
    });
  }
}
