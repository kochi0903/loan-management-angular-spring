import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <div class="min-h-screen bg-[#F6F8F7] text-[#172A2E] flex flex-col">
      <app-navbar />
      <div class="flex-1">
        <router-outlet />
      </div>
    </div>
  `
})
export class AppComponent {}
