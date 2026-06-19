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
  selector: 'app-venta-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ErrorMessageComponent],
  templateUrl: './venta-form.component.html',
  styleUrl: './venta-form.component.scss',
})
export class VentaFormComponent implements OnInit {
  clientes: any[] = [];
  sucursales: any[] = [];
  usuarios: any[] = [];
  productos: any[] = [];
  error = '';
  saving = false;
  createdSale: { id_venta: number; numero_factura: string } | null = null;

  form = this.fb.group({
    id_cliente: [''],
    id_sucursal: ['', Validators.required],
    id_usuario: ['', Validators.required],
    tipo_pago: ['CONTADO', Validators.required],
    descuento: [0, [Validators.min(0)]],
    nit_cliente: [''],
    razon_social_cliente: [''],
    carrito: this.fb.array([]),
  });

  constructor(private fb: FormBuilder, private api: EntityApiService, private router: Router) {}

  get carrito(): FormArray { return this.form.get('carrito') as FormArray; }
  get subtotal(): number { return this.carrito.controls.reduce((sum, control) => sum + Number(control.get('subtotal')?.value || 0), 0); }
  get total(): number { return Math.max(this.subtotal - Number(this.form.get('descuento')?.value || 0), 0); }

  ngOnInit(): void {
    this.form.get('tipo_pago')?.valueChanges.subscribe((tipo) => {
      const cliente = this.form.get('id_cliente');
      tipo === 'CREDITO' ? cliente?.addValidators(Validators.required) : cliente?.removeValidators(Validators.required);
      cliente?.updateValueAndValidity();
    });

    forkJoin({
      clientes: this.api.list('clientes'),
      sucursales: this.api.list('sucursales'),
      usuarios: this.api.list('usuarios'),
      productos: this.api.list('productos'),
    }).subscribe({
      next: (data) => {
        Object.assign(this, data);
        this.addDetalle();
      },
      error: (error) => this.error = error.message || 'No se pudieron cargar los datos',
    });
  }

  addDetalle(): void {
    const group = this.fb.group({
      id_producto: ['', Validators.required],
      cantidad: [1, [Validators.required, Validators.min(1)]],
      precio_unitario: [0, [Validators.required, Validators.min(0)]],
      descripcion: [''],
      subtotal: [{ value: 0, disabled: true }],
    });
    group.get('id_producto')?.valueChanges.subscribe((id) => {
      const producto = this.productos.find((item) => item.id_producto === id);
      if (producto) group.get('precio_unitario')?.setValue(Number(producto.precio_venta || 0));
    });
    group.valueChanges.subscribe(() => {
      group.get('subtotal')?.setValue(
        Number(group.get('cantidad')?.value || 0) * Number(group.get('precio_unitario')?.value || 0),
        { emitEvent: false },
      );
    });
    this.carrito.push(group);
  }

  removeDetalle(index: number): void {
    this.carrito.removeAt(index);
  }

  onClienteChange(id: any): void {
    const cliente = this.clientes.find((c) => c.id_cliente === id);
    if (cliente) {
      this.form.patchValue({
        nit_cliente: cliente.nit_ci || '',
        razon_social_cliente: `${cliente.nombres || ''} ${cliente.apellidos || ''}`.trim(),
      });
    }
  }

  downloadPdf(): void {
    if (!this.createdSale) return;
    this.api.getInvoicePdf(this.createdSale.id_venta).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    });
  }

  submit(): void {
    if (this.form.invalid || this.carrito.length === 0) {
      this.form.markAllAsTouched();
      this.error = this.form.get('id_cliente')?.hasError('required') ? 'En ventas a credito debe seleccionar un cliente.' : '';
      return;
    }
    this.saving = true;
    const raw = this.form.getRawValue();
    const payload = {
      id_cliente: raw.id_cliente ? Number(raw.id_cliente) : null,
      id_sucursal: Number(raw.id_sucursal),
      id_usuario: Number(raw.id_usuario),
      tipo_pago: raw.tipo_pago,
      descuento: Number(raw.descuento || 0),
      nit_cliente: raw.nit_cliente || undefined,
      razon_social_cliente: raw.razon_social_cliente || undefined,
      carrito: raw.carrito.map((item: any) => ({
        id_producto: Number(item.id_producto),
        cantidad: Number(item.cantidad),
        precio_unitario: Number(item.precio_unitario),
        descripcion: item.descripcion || undefined,
      })),
    };
    this.api.create('ventas', payload).subscribe({
      next: (result: any) => {
        this.createdSale = { id_venta: result.id_venta, numero_factura: result.numero_factura };
        this.saving = false;
      },
      error: (error) => {
        this.saving = false;
        this.error = error.message || 'No se pudo registrar la venta';
      },
    });
  }
}
