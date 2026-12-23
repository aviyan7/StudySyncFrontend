import {Component, OnInit} from '@angular/core';
import {
  Validators,
  AbstractControl,
  UntypedFormGroup, UntypedFormBuilder
} from '@angular/forms';
import {Router} from '@angular/router';
import {AuthService} from '../services/auth.service';
import {ToastrService} from 'ngx-toastr';
import {finalize} from 'rxjs';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  btnStatus: string = 'Sign In';

  errorMessage: string = '';

  loginForm: UntypedFormGroup = new UntypedFormGroup({});

  submitted: boolean = false;

  showPassword: boolean = false;

  currentYear = new Date().getFullYear();

  isLoading: boolean = false;

  isSubmitting: boolean = false;

  constructor(
    private authService: AuthService,
    private formBuilder: UntypedFormBuilder,
    private router: Router,
    private toastr: ToastrService
  ) {
  }

  ngOnInit(): void {
    this.initLoginForm();
  }

  initLoginForm() {
    this.loginForm = this.formBuilder.group({
      email: [
        null,
        Validators.compose([Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)])
      ],
      password: [
        null,
        Validators.compose([Validators.required, Validators.minLength(6)])
      ]
    });
  }

  onSubmit(): void {
    this.submitted = true;

    if (this.loginForm.invalid || this.isSubmitting) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.onUserLogin(this.loginForm.value);
  }

  get form(): { [key: string]: AbstractControl } {
    return this.loginForm.controls;
  }

  onUserLogin(loginDetails: any) {
    if (!this.loginForm.valid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.isLoading = true;
    this.btnStatus = 'Please Wait ...';
    this.errorMessage = '';

    this.authService.loginUser(loginDetails).pipe(
      finalize(() => {
        this.isSubmitting = false;
        this.isLoading = false;
        this.btnStatus = 'Sign In';
      })
    ).subscribe({
      next: () => {
        const role = localStorage.getItem('role');
        this.router.navigate([role === 'ADMIN' ? '/admin' : '/home/dashboard']);
        this.toastr.success('Signed in successfully.', 'Success');
      },
      error: (error: any) => {
        this.errorMessage = error?.status === 401
          ? 'Invalid email or password.'
          : 'Unable to sign in right now. Please try again.';
        this.toastr.warning(this.errorMessage, 'Sign in failed');
      }
    });
  }

  onLogOut(){
    console.log(localStorage);
    localStorage.clear();
  }

  onPasswordToggle() {
    this.showPassword = !this.showPassword;
  }

  onPasswordReset() {
    this.router.navigate(['/auth/forgot-password']);
  }

  onCreateAccount() {
    this.router.navigate(['/auth/signup']);
  }
}
