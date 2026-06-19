import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
  selector: 'app-compra-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTableModule, ErrorMessageComponent, LoadingComponent],
  templateUrl: './compra-detail.component.html',
  styleUrl: './compra-detail.component.scss'
})
export class CompraDetailComponent implements OnInit {
  mode: 'detail' | 'edit' = 'detail';
  idCompra = 0;
  loading = true;
  saving = false;
  error = '';
  proveedores: any[] = [];
  sucursales: any[] = [];
  usuarios: any[] = [];
  productos: any[] = [];
  displayedColumns = ['producto', 'cantidad', 'precio_compra', 'subtotal'];

  form = this.fb.group({
    id_proveedor: ['', Validators.required],
    id_sucursal: ['', Validators.required],
    id_usuario: ['', Validators.required],
    fecha_compra: ['', Validators.required],
    tipo_pago: ['CONTADO', Validators.required],
    estado: ['REGISTRADA', Validators.required],
    detalles: this.fb.array([])
  });

  constructor(private route: ActivatedRoute, private router: Router, private fb: FormBuilder, private api: EntityApiService) {}

  get isEdit(): boolean { return this.mode === 'edit'; }
  get detalles(): FormArray { return this.form.get('detalles') as FormArray; }
  get subtotal(): number { return this.detalles.controls.reduce((sum, control) => sum + Number(control.get('subtotal')?.value || 0), 0); }
  get total(): number { return this.subtotal; }

  ngOnInit(): void {
    this.mode = this.route.snapshot.data['mode'] || 'detail';
    this.idCompra = Number(this.route.snapshot.paramMap.get('id'));

    forkJoin({
      compra: this.api.get('compras', this.idCompra),
      proveedores: this.api.list('proveedores'),
      sucursales: this.api.list('sucursales'),
      usuarios: this.api.list('usuarios'),
      productos: this.api.list('productos')
    }).subscribe({
      next: (data: any) => {
        this.proveedores = data.proveedores;
        this.sucursales = data.sucursales;
        this.usuarios = data.usuarios;
        this.productos = data.productos;
        const compra = data.compra;
        const detalles = compra.detalles || [];
        this.patchCompra(compra, detalles);
        this.loading = false;
      },
      error: (error) => {
        this.error = error.message || 'No se pudo cargar la compra';
        this.loading = false;
      }
    });
  }

  patchCompra(compra: any, detalles: any[]): void {
    this.form.patchValue(compra);
    detalles.forEach((detalle) => this.addDetalle(detalle));
    if (!this.isEdit) {
      this.form.disable();
    }
  }

  addDetalle(detalle?: any): void {
    const group = this.fb.group({
      id_producto: [detalle?.id_producto || '', Validators.required],
      cantidad: [detalle?.cantidad || 1, [Validators.required, Validators.min(1)]],
      precio_compra: [detalle?.precio_compra || 0, [Validators.required, Validators.min(0)]],
      subtotal: [{ value: detalle?.subtotal || 0, disabled: true }]
    });
    group.valueChanges.subscribe(() => {
      group.get('subtotal')?.setValue(Number(group.get('cantidad')?.value || 0) * Number(group.get('precio_compra')?.value || 0), { emitEvent: false });
    });
    this.detalles.push(group);
  }

  removeDetalle(index: number): void {
    this.detalles.removeAt(index);
  }

  productoNombre(idProducto: number): string {
    return this.productos.find((item) => Number(item.id_producto) === Number(idProducto))?.nombre || String(idProducto);
  }

  submit(): void {
    if (this.form.invalid || this.detalles.length === 0) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    const payload = { ...this.form.getRawValue(), subtotal: this.subtotal, total: this.total };
    this.api.update('compras', this.idCompra, payload).subscribe({
      next: () => this.router.navigate(['/compras/compras', this.idCompra]),
      error: (error) => {
        this.error = error.message || 'No se pudo actualizar la compra';
        this.saving = false;
      }
    });
  }
}
