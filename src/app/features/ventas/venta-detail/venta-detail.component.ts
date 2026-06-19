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
import { EntityApiService } from '../../../core/services/entity-api.service';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';

@Component({
  selector: 'app-venta-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ErrorMessageComponent, LoadingComponent],
  templateUrl: './venta-detail.component.html',
  styleUrl: './venta-detail.component.scss',
})
export class VentaDetailComponent implements OnInit {
  mode: 'detail' | 'edit' = 'detail';
  idVenta = 0;
  loading = true;
  saving = false;
  error = '';
  clientes: any[] = [];
  sucursales: any[] = [];
  usuarios: any[] = [];
  productos: any[] = [];
  venta: any = null;
  factura: any = null;
  detallesVenta: any[] = [];

  form = this.fb.group({
    id_cliente: [''],
    id_sucursal: ['', Validators.required],
    id_usuario: ['', Validators.required],
    fecha_venta: ['', Validators.required],
    tipo_pago: ['CONTADO', Validators.required],
    descuento: [0, [Validators.min(0)]],
    estado: ['REGISTRADA', Validators.required],
    detalles: this.fb.array([]),
  });

  constructor(private route: ActivatedRoute, private router: Router, private fb: FormBuilder, private api: EntityApiService) {}

  get isEdit(): boolean { return this.mode === 'edit'; }
  get detalles(): FormArray { return this.form.get('detalles') as FormArray; }
  get subtotal(): number { return this.detalles.controls.reduce((sum, control) => sum + Number(control.get('subtotal')?.value || 0), 0); }
  get total(): number { return Math.max(this.subtotal - Number(this.form.get('descuento')?.value || 0), 0); }

  ngOnInit(): void {
    this.mode = this.route.snapshot.data['mode'] || 'detail';
    this.idVenta = Number(this.route.snapshot.paramMap.get('id'));
    this.form.get('tipo_pago')?.valueChanges.subscribe((tipo) => this.toggleClienteRequired(tipo));

    forkJoin({
      venta: this.api.get('ventas', this.idVenta),
      clientes: this.api.list('clientes'),
      sucursales: this.api.list('sucursales'),
      usuarios: this.api.list('usuarios'),
      productos: this.api.list('productos'),
    }).subscribe({
      next: (data: any) => {
        this.venta = data.venta;
        this.clientes = data.clientes;
        this.sucursales = data.sucursales;
        this.usuarios = data.usuarios;
        this.productos = data.productos;
        this.factura = data.venta.factura || null;
        this.detallesVenta = data.venta.detalle_ventas || [];
        this.patchVenta(data.venta, this.detallesVenta);
        this.loading = false;
      },
      error: (error) => {
        this.error = error.message || 'No se pudo cargar la venta';
        this.loading = false;
      },
    });
  }

  patchVenta(venta: any, detalles: any[]): void {
    this.form.patchValue({ ...venta, id_cliente: venta.id_cliente ?? '' });
    detalles.forEach((detalle) => this.addDetalle(detalle));
    this.toggleClienteRequired(venta.tipo_pago);
    if (!this.isEdit) {
      this.form.disable();
    }
  }

  addDetalle(detalle?: any): void {
    const group = this.fb.group({
      id_producto: [detalle?.id_producto || '', Validators.required],
      cantidad: [detalle?.cantidad || 1, [Validators.required, Validators.min(1)]],
      precio_venta: [detalle?.precio_venta || 0, [Validators.required, Validators.min(0)]],
      subtotal: [{ value: detalle?.subtotal || 0, disabled: true }],
    });

    group.get('id_producto')?.valueChanges.subscribe((id) => {
      const producto = this.productos.find((item) => Number(item.id_producto) === Number(id));
      if (producto) group.get('precio_venta')?.setValue(Number(producto.precio_venta || 0));
    });
    group.valueChanges.subscribe(() => {
      group.get('subtotal')?.setValue(Number(group.get('cantidad')?.value || 0) * Number(group.get('precio_venta')?.value || 0), { emitEvent: false });
    });
    this.detalles.push(group);
  }

  removeDetalle(index: number): void {
    this.detalles.removeAt(index);
  }

  downloadPdf(): void {
    this.api.getInvoicePdf(this.idVenta).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    });
  }

  submit(): void {
    if (this.form.invalid || this.detalles.length === 0) {
      this.form.markAllAsTouched();
      this.error = this.form.get('id_cliente')?.hasError('required') ? 'En ventas a credito debe seleccionar un cliente.' : '';
      return;
    }

    this.saving = true;
    const payload = { ...this.form.getRawValue(), subtotal: this.subtotal, total: this.total };
    this.api.update('ventas', this.idVenta, payload).subscribe({
      next: () => this.router.navigate(['/ventas/ventas', this.idVenta]),
      error: (error) => {
        this.error = error.message || 'No se pudo actualizar la venta';
        this.saving = false;
      },
    });
  }

  private toggleClienteRequired(tipo: string | null): void {
    const cliente = this.form.get('id_cliente');
    tipo === 'CREDITO' ? cliente?.addValidators(Validators.required) : cliente?.removeValidators(Validators.required);
    cliente?.updateValueAndValidity({ emitEvent: false });
  }
}
