import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import {MainBaseComponent} from './main-base/main-base.component';
import {DashboardComponent} from './dashboard/dashboard.component';
import {CreatePostComponent} from './create-post/create-post.component';
import {CreateSubgroupComponent} from "./create-subgroup/create-subgroup.component";
import {AuthGuard} from "../core_module/auth-guards/auth-guard";
import {UserProfileComponent} from "./user-profile/user-profile.component";
import {SubGroupComponent} from "./sub-group/sub-group.component";
import {StudyWorkspaceComponent} from "./study-workspace/study-workspace.component";

const routes: Routes = [
  {
    path: '', component: MainBaseComponent,
    children: [
      {path: 'dashboard', component: DashboardComponent, data: {title: 'Application Dashboard'}, canActivate: [AuthGuard]},
      {path: 'create-new-post', component: CreatePostComponent, data: {title: 'Post Your Idea'}, canActivate: [AuthGuard]},
      {path: 'create-new-subGroup', component: CreateSubgroupComponent, data: {title: 'Create New Group'}, canActivate: [AuthGuard]},
      {path: 'group', component: SubGroupComponent, data: {title: 'Group'}, canActivate: [AuthGuard]},
      {path: 'study-workspace', component: StudyWorkspaceComponent, data: {title: 'Study Workspace'}, canActivate: [AuthGuard]},
      {path: 'user-profile', component: UserProfileComponent, data: {title: 'User Profile'}, canActivate: [AuthGuard]}
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FeatureRoutingModule { }
