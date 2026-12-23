import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {map, Observable} from 'rxjs';
import {HttpUtils} from '../../core_module/utils/http-utils/http-utils';
import {environment} from "../../../environments/environment";
import jwt_decode from 'jwt-decode';


@Injectable({
  providedIn: 'root'
})
export class AuthService {

  static API = 'auth/register';
  apiUrlEndPoint: string = '/auth/register';
  apiUrlEndPoint2: string = '/auth/authenticate';
  apiUrlEndPoint3: string = '/auth';
  baseUrl: string = environment.baseUrl;
  private isAuthenticate = false;

  constructor(
    private httpClient: HttpClient
  ) {}

  protected getApi(): string {
    return AuthService.API;
  }

  registerNewUser(data: any): Observable<any>{
    return this.httpClient.post(this.baseUrl.concat(this.apiUrlEndPoint),data).pipe(
      map((res: any)=>{
        if(res){
          console.log("hh",res);
        }
      }));
  }

  loginUser(data: any): Observable<any>{
    return this.httpClient.post(this.baseUrl.concat(this.apiUrlEndPoint2), data).pipe(
      map((res: any) => {
        const token = res?.token;
        if (!token) {
          throw new Error('Authentication response did not include a token.');
        }

        const decoded: any = jwt_decode(token);
        const authority = decoded?.role?.[0]?.authority
          || decoded?.roles?.[0]?.authority
          || decoded?.role
          || '';

        localStorage.setItem('role', authority);
        localStorage.setItem('token', token);
        this.isAuthenticate = true;
        return res;
      })
    );
  }

  resetPassword(data: any): Observable<any>{
    return this.httpClient.post(this.baseUrl.concat("/user/reset-password"),data).pipe(
      map((res: any)=>{
        if(res){
          return res;
        }
      })
    );
  }

  onForgotPassword(email: string) {
    return this.httpClient.post(this.baseUrl.concat(this.apiUrlEndPoint3.concat('/email/forgot-password')),email).pipe(
      map((res: any)=>{
        if(res){
          return res;
        }
      })
    );
  }

  getUser(data: any) {
    return this.httpClient.post(this.baseUrl.concat(this.apiUrlEndPoint2),data).pipe(
      map((res: any)=>{
        if(res){
          return res;
        }
      })
    );
  }

  onSignOut() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    this.isAuthenticate = false;
  }

  sendVerificationEmailLink(user: any) {
    return user.sendEmailVerification();
  }

  saveUserDetailsOnRegisterUser(data: any): Observable<any> {
    const api = `${this.getApi()}`;
    const req = HttpUtils.getRequest(api);
    return this.httpClient.post(req.url, data);
  }

  isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    if (!token) {
      this.isAuthenticate = false;
      return false;
    }

    try {
      const decoded: any = jwt_decode(token);
      if (!decoded?.exp) {
        return false;
      }
      this.isAuthenticate = decoded.exp * 1000 > Date.now();
      return this.isAuthenticate;
    } catch {
      this.isAuthenticate = false;
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      return false;
    }
  }

  onVerifyOTP(otp: any) {
    return this.httpClient.post(this.baseUrl.concat(this.apiUrlEndPoint3.concat('/verify-otp')),otp).pipe(
      map((res: any)=>{
        if(res){
          return res;
        }
      })
    );
  }


  // getSavedUserDetailsById(uid: any): Observable<any> {
  //   const dbRef = this.firebase.database.ref('users');
  //   return Observable.create((observer: any) => {
  //     const callback = dbRef.orderByChild("uid")
  //       .equalTo(uid)
  //       .on('child_added', (snap:any) => {
  //         console.log('sadfasdf: ', snap);
  //         observer.next(snap.val());
  //       }, (error:any) => observer.error(error));
  //     return () => dbRef.off('child_added', callback);
  //   });
  // }
}
