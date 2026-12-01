import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ModalActivo } from '../../../core/modal/modal.service';
import { Input } from '@angular/core';


@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-image-modal',
    imports: [],
    templateUrl: './image-modal.component.html',
    styleUrls: ['./image-modal.component.css']
})

export class ImageModalComponent {
  activeModal = inject(ModalActivo);

  @Input() selectedImageUrl: string | null = null;
}