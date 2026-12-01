import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Input } from '@angular/core';


@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-image-modal',
    imports: [],
    templateUrl: './image-modal.component.html',
    styleUrls: ['./image-modal.component.css']
})

export class ImageModalComponent {
  activeModal = inject(NgbActiveModal);

  @Input() selectedImageUrl: string | null = null;
}