import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { EntityApiService } from '../../../core/services/entity-api.service';
import { ENTITY_CONFIGS, FEATURE_ENTITIES, EntityConfig, EntityField } from '../../../core/config/entity-config';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { ErrorMessageComponent } from '../error-message/error-message.component';
import { LoadingComponent } from '../loading/loading.component';
import { Pagination } from '../../../core/models/supermercado.models';

@Component({
  selector: 'app-entity-crud',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, RouterLinkActive, MatButtonModule, MatCardModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, MatPaginatorModule, MatSelectModule, MatTableModule, ErrorMessageComponent, LoadingComponent],
  templateUrl: './entity-crud.component.html',
  styleUrl: './entity-crud.component.scss'
})
export class EntityCrudComponent implements OnInit {
  @ViewChild(MatPaginator) paginator?: MatPaginator;

  config!: EntityConfig;
  mode: 'list' | 'new' | 'edit' | 'detail' = 'list';
  rows: any[] = [];
  displayedColumns: string[] = [];
  form = this.fb.group({});
  loading = true;
  saving = false;
  error = '';
  id?: string;
  relationOptions: Record<string, any[]> = {};
  totalCount = 0;
  pageIndex = 0;
  pageSize = 20;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    public api: EntityApiService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      this.config = this.api.config(data['entity']);
      this.mode = data['mode'] || 'list';
      this.id = this.route.snapshot.paramMap.get('id') || undefined;
      this.displayedColumns = [this.config.idKey, ...this.config.fields.map((field) => field.key), ...(this.showActions() ? ['acciones'] : [])];
      this.loadRelations();
    });
  }

  loadRelations(): void {
    this.loading = true;
    this.error = '';
    const relationFields = this.config.fields.filter((field) => field.relation);
    const requests = relationFields.length
      ? forkJoin(Object.fromEntries(relationFields.map((field) => [field.relation!, this.api.list(field.relation!)])))
      : of({});

    requests.subscribe({
      next: (relations) => {
        this.relationOptions = relations as Record<string, any[]>;
        this.mode === 'list' ? this.loadList() : this.buildForm();
      },
      error: (error) => this.fail(error)
    });
  }

  loadList(): void {
    this.api.getPaged(this.config.key, this.pageIndex + 1, this.pageSize).subscribe({
      next: (result) => {
        this.rows = result.data || [];
        this.totalCount = result.pagination?.count || this.rows.length;
        this.loading = false;
      },
      error: (error) => this.fail(error)
    });
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loading = true;
    this.loadList();
  }

  buildForm(): void {
    const group: Record<string, any> = {};
    for (const field of this.config.fields) {
      const validators = [];
      if (field.required) validators.push(Validators.required);
      if (field.type === 'email') validators.push(Validators.email);
      if (field.min !== undefined) validators.push(Validators.min(field.min));
      group[field.key] = ['', validators];
    }
    this.form = this.fb.group(group);

    if (this.mode === 'edit' || this.mode === 'detail') {
      this.api.get(this.config.key, this.id!).subscribe({
        next: (item) => {
          this.form.patchValue(item);
          if (this.mode === 'detail') this.form.disable();
          this.loading = false;
        },
        error: (error) => this.fail(error)
      });
      return;
    }

    this.patchDefaults();
    this.loading = false;
  }

  patchDefaults(): void {
    const defaults: Record<string, any> = {};
    for (const field of this.config.fields) {
      if (field.key === 'estado') defaults[field.key] = field.options?.[0] || 'ACTIVO';
      if (field.type === 'date') defaults[field.key] = new Date().toISOString().slice(0, 10);
      if (field.type === 'number') defaults[field.key] = 0;
    }
    this.form.patchValue(defaults);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const payload = { ...this.form.getRawValue() };
    if (this.config.key === 'clientes' && 'estado' in payload) {
      payload.estado = payload.estado === 'ACTIVO';
    }
    const request = this.mode === 'edit'
      ? this.api.update(this.config.key, this.id!, payload)
      : this.api.create(this.config.key, payload);

    request.subscribe({
      next: () => this.router.navigate(['../..'], { relativeTo: this.route }),
      error: (error) => {
        this.saving = false;
        this.fail(error);
      }
    });
  }

  remove(row: any): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { title: `Eliminar ${this.config.title}`, message: 'Esta accion llamara al endpoint DELETE configurado.' }
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.api.delete(this.config.key, row[this.config.idKey]).subscribe({
        next: () => this.loadList(),
        error: (error) => this.fail(error)
      });
    });
  }

  cellValue(row: any, field: EntityField): string {
    if (!field.relation) return row[field.key];
    const relationConfig = this.api.config(field.relation);
    const match = this.relationOptions[field.relation]?.find((item) => item[relationConfig.idKey] === row[field.key]);
    return match ? match[relationConfig.displayKey] : row[field.key];
  }

  optionLabel(relation: string, item: any): string {
    const config = this.api.config(relation);
    return item[config.displayKey] ?? item[config.idKey];
  }

  createButtonLabel(): string {
    if (this.config.key === 'compras') return 'Nueva compra';
    if (this.config.key === 'ventas') return 'Nueva venta';
    return 'Crear';
  }

  canCreate(): boolean {
    return !['inventarios', 'movimientos', 'cxc', 'cxp', 'finanzas_cxp', 'pagos_cliente', 'pagos_proveedor', 'finanzas_pagos_proveedor'].includes(this.config.key);
  }

  showActions(): boolean {
    return !['inventarios', 'movimientos'].includes(this.config.key);
  }

  featureNav(): EntityConfig[] {
    return [...FEATURE_ENTITIES[this.config.feature]].map((key) => ENTITY_CONFIGS[key]);
  }

  entityPath(key: string): string {
    if (key === 'finanzas_cxp') return '/finanzas/cuentas-por-pagar';
    if (key === 'finanzas_pagos_proveedor') return '/finanzas/pagos-proveedores';
    if (key === 'pagos_cliente') return '/finanzas/pagos-clientes';
    return `/${this.config.feature}/${key}`;
  }

  private fail(error: any): void {
    this.error = error?.message || 'No se pudo completar la operacion';
    this.loading = false;
  }
}
