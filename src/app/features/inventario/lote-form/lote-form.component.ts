import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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
  selector: 'app-lote-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ErrorMessageComponent],
  templateUrl: './lote-form.component.html',
  styleUrl: './lote-form.component.scss',
})
export class LoteFormComponent implements OnInit {
  productos: any[] = [];
  sucursales: any[] = [];
  error = '';
  saving = false;

  form = this.fb.group({
    id_producto: ['', Validators.required],
    id_sucursal: ['', Validators.required],
    cantidad: [0, [Validators.required, Validators.min(1)]],
    costo_unitario: [0, [Validators.min(0)]],
    precio_venta: [0, [Validators.min(0)]],
    referencia: [''],
  });

  constructor(private fb: FormBuilder, private api: EntityApiService, private router: Router) {}

  ngOnInit(): void {
    forkJoin({
      productos: this.api.list('productos'),
      sucursales: this.api.list('sucursales'),
    }).subscribe({
      next: (data) => Object.assign(this, data),
      error: (err) => this.error = err.message || 'No se pudieron cargar los datos',
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const raw = this.form.getRawValue();
    const payload: any = {
      id_producto: Number(raw.id_producto),
      id_sucursal: Number(raw.id_sucursal),
      cantidad: Number(raw.cantidad),
    };
    if (raw.costo_unitario) payload.costo_unitario = Number(raw.costo_unitario);
    if (raw.precio_venta) payload.precio_venta = Number(raw.precio_venta);
    if (raw.referencia) payload.referencia = raw.referencia;
    this.api.createLote(payload).subscribe({
      next: () => this.router.navigate(['/inventario/lotes']),
      error: (err) => {
        this.saving = false;
        this.error = err.message || 'No se pudo crear el lote';
      },
    });
  }
}
