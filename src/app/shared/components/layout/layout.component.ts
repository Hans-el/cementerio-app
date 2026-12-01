import { Component, ChangeDetectionStrategy } from '@angular/core';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { RouterOutlet } from '@angular/router';


@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-layout',
    imports: [SidebarComponent, RouterOutlet],
    templateUrl: './layout.component.html',
    styleUrls: ['./layout.component.css']
})
export class LayoutComponent {}
