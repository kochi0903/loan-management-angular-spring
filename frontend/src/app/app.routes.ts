import { Routes } from "@angular/router";
import { authGuard, guestGuard } from "./core/guards/auth.guard";
import { LoginComponent } from "./features/auth/login.component";
import { RegisterComponent } from "./features/auth/register.component";
import { LoanListComponent } from "./features/loans/loan-list.component";
import { LoanDetailComponent } from "./features/loans/loan-detail.component";

export const routes: Routes = [
  { path: "login", component: LoginComponent, canActivate: [guestGuard] },
  { path: "register", component: RegisterComponent, canActivate: [guestGuard] },
  { path: "loans", component: LoanListComponent, canActivate: [authGuard] },
  {
    path: "loans/:id",
    component: LoanDetailComponent,
    canActivate: [authGuard],
  },
  { path: "", redirectTo: "loans", pathMatch: "full" },
  { path: "**", redirectTo: "loans" },
];
