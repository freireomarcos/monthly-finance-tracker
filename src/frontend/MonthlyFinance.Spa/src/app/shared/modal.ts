import { AfterViewInit, ChangeDetectionStrategy, Component, OnDestroy, TemplateRef, inject, input, output, viewChild } from '@angular/core';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule],
  template: `
    <ng-template #content>
      <h2 mat-dialog-title>{{ heading() }}</h2>
      <mat-dialog-content><ng-content /></mat-dialog-content>
      <mat-dialog-actions align="end"><ng-content select="[modal-footer]" /></mat-dialog-actions>
    </ng-template>
  `
})
export class Modal implements AfterViewInit, OnDestroy {
  private readonly dialog = inject(MatDialog);
  private readonly template = viewChild.required<TemplateRef<unknown>>('content');
  private reference: MatDialogRef<unknown> | null = null;
  private subscription: Subscription | null = null;

  readonly heading = input.required<string>();
  readonly maxWidth = input<string | null>(null);
  readonly closed = output<void>();

  ngAfterViewInit(): void {
    this.reference = this.dialog.open(this.template(), { maxWidth: this.maxWidth() ?? '560px', width: '100%', enterAnimationDuration: 0, exitAnimationDuration: 0, autoFocus: 'dialog', restoreFocus: false });
    this.subscription = this.reference.afterClosed().subscribe(() => this.closed.emit());
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.reference?.close();
  }
}
