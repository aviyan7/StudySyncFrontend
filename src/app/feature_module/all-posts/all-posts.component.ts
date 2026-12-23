import {Component, HostListener, OnInit} from '@angular/core';
import {FeatureService} from '../services/feature.service';
import {CreatePostRequestModel} from '../models/create-post-request.model';
import {PostActionRequestDetailsModel} from '../models/post-action-request-details.model';
import {AuthService} from '../../auth_module/services/auth.service';
import {FilterUtil} from '../../core_module/utils/filter-util';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {PostCommentComponent} from '../post-comment/post-comment.component';
import {ToastrService} from "ngx-toastr";

@Component({
  selector: 'app-all-posts',
  templateUrl: './all-posts.component.html',
  styleUrls: ['./all-posts.component.scss']
})
export class AllPostsComponent implements OnInit {

  Object = Object;
  showAllComments: boolean = false;
  loading = false;
  currentPage = 0;
  pageSize = 10;
  searchTerm = '';
  lastPage = false;

  allPosts: Array<any> = new Array<any>();

  postActionRequestDetailsModel: PostActionRequestDetailsModel = new PostActionRequestDetailsModel();
  constructor(
    private featureService: FeatureService,
    private toastr: ToastrService,
    private authService: AuthService,
    private modalService: NgbModal
  ) { }

  ngOnInit(): void {
    this.getAllPosts(true);
    this.getUserDetails();
  }

  getPostAfterComment(event: any){
    this.allPosts?.forEach((f: any)=>{
      if(f?.id==event?.id){
        f.comment = event?.comment;
      }
    })
  }

  getAllPosts(reset: boolean = false) {
    if (this.loading || (this.lastPage && !reset)) {
      return;
    }
    if (reset) {
      this.currentPage = 0;
      this.lastPage = false;
      this.allPosts = [];
    }

    this.loading = true;
    this.featureService.getAllPosts(this.currentPage, this.pageSize).subscribe({
      next: (res: any) => {
        const posts = res?.content || res || [];
        const uniquePosts = posts.filter((post: any) =>
          !this.allPosts.some(existing => existing.id === post.id)
        );
        this.allPosts.push(...uniquePosts);
        this.lastPage = res?.last === true || posts.length < this.pageSize;
        this.currentPage++;
      },
      error: (err: any) => {
        this.toastr.error("Something went wrong and unable to get posts", "Error Occurs");
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  get filteredPosts(): Array<any> {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      return this.allPosts;
    }
    return this.allPosts.filter(post =>
      `${post?.postName || ''} ${post?.description || ''} ${post?.userName || ''}`
        .toLowerCase()
        .includes(term)
    );
  }

  sellAllComments(data: boolean){
    data ? this.showAllComments = false : this.showAllComments = true;
  }

  getUserDetails() {
    // this.authService.getUser();
    // this.authService.getUser().subscribe((user: any) => {
    //   this.authService.getSavedUserDetailsById(user?.uid).subscribe({
    //     next: (res: any) => {
    //       this.postActionRequestDetailsModel.user = res;
    //     }, error: (err: any) => {
    //     },
    //   });
    // });
  }

  onWriteCommentBtnClick(post: CreatePostRequestModel) {
    const modalRef = this.modalService.open(PostCommentComponent);
    modalRef.componentInstance.responseEmitter.subscribe((response: any) => {
      if (response) {
        this.postActionRequestDetailsModel.text = response;
        this.postActionRequestDetailsModel.postId = post.id;

        // post?.comments?.push(this.postActionRequestDetailsModel);
        this.featureService.postComment(this.postActionRequestDetailsModel).subscribe({
          next: (response: any)=>{
            this.toastr.success('Comment posted successfully !', 'Success');
                this.getAllPosts();
                this.modalService.dismissAll();
          },
          error: (error: any) => {
                this.toastr.error('Something went wrong, Unable to post the comment !', 'Error Occurs');
              },
        })

      } else {
        this.modalService.dismissAll();
      }
    });
  }

  onLikeBtnClick(post: CreatePostRequestModel) {
    // this.postActionRequestDetailsModel.upVote
    post.totalVotes?.push(this.postActionRequestDetailsModel);

    // this.featureService.updatePostDetails(post, Object.keys(FilterUtil.filterObjectIfIdMatched(this.allPosts, post?.id))[0]).subscribe({
    //   next: (res: any) => {
    //     this.getAllPosts();
    //   },
    //   error: (error: any) => {},
    // });
  }

  @HostListener('window:scroll', ['$event'])
  onScroll(event: any) {
    const windowHeight = 'innerHeight' in window ? window.innerHeight : document.documentElement.offsetHeight;
    const body = document.body;
    const html = document.documentElement;
    const docHeight = Math.max(body.scrollHeight, body.offsetHeight, html.clientHeight, html.scrollHeight, html.offsetHeight);

    const windowBottom = windowHeight + window.pageYOffset;
    if (windowBottom >= docHeight - 200 && !this.loading && !this.lastPage) {
      this.getAllPosts();
    }
  }
}
