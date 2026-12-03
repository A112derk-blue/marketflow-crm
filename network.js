
(() => {
  const style = document.createElement("style");
  style.textContent = `
    .mf-network-overlay{position:fixed;inset:0;z-index:9999;background:#09090b;color:#f7f7f8;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;touch-action:pan-y;font-family:Arial,sans-serif}
    .mf-network{max-width:850px;margin:auto;padding:18px;padding-bottom:110px}
    .mf-network-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0 20px;border-bottom:1px solid #303036}
    .mf-network-title{font-size:23px;font-weight:900}
    .mf-network-title span{color:#ff7200}
    .mf-network-top-actions{display:flex;align-items:center;gap:8px}
    .mf-network button{cursor:pointer;border:0;border-radius:9px;padding:10px 14px;font-weight:700}
    .mf-orange{background:#ff7200;color:white}
    .mf-dark{background:#222228;color:#fff}
    .mf-delete{background:#3a1717;color:#ff7777}
    .mf-network-back{background:#222228;color:white;font-size:14px}
    .mf-network-tabs{display:flex;gap:8px;overflow-x:auto;padding:15px 0;overscroll-behavior-x:contain}
    .mf-network-tabs button{white-space:nowrap;background:#19191d;color:#ddd}
    .mf-network-tabs button.active{background:#ff7200;color:white}
    .mf-network-card{background:#121215;border:1px solid #303036;border-radius:15px;padding:17px;margin:14px 0}
    .mf-network textarea,.mf-network input:not([type=file]),.mf-network select{width:100%;box-sizing:border-box;background:#19191d;color:white;border:1px solid #303036;border-radius:10px;padding:13px;font:inherit;margin:7px 0}
    .mf-network textarea{min-height:100px;resize:vertical}
    .mf-network input[type=file]{display:none}
    .mf-network-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
    .mf-network-muted{color:#a1a1aa;font-size:13px}
    .mf-network-post{line-height:1.6;white-space:pre-wrap;margin:14px 0}
    .mf-network-media{width:100%;max-height:480px;object-fit:contain;border-radius:10px;background:#09090b;margin-top:10px}
    .mf-network-status{padding:12px;color:#ff963d}
    .mf-network-close{background:#222228;color:white;font-size:18px}
    .mf-network-post-actions{display:flex;justify-content:flex-end;margin-top:12px;padding-top:12px;border-top:1px solid #303036}
    .mf-network-profile{display:flex;gap:13px;align-items:flex-start}
    .mf-network-avatar{width:58px;height:58px;flex-shrink:0;border-radius:50%;object-fit:cover;background:#29292f}
    .mf-network-avatar-placeholder{width:58px;height:58px;flex-shrink:0;border-radius:50%;background:#29292f;display:flex;align-items:center;justify-content:center;font-size:21px;font-weight:800;color:#ff963d}
    .mf-network-profile-info{flex:1;min-width:0}
    .mf-network-profile-name{font-weight:800;font-size:16px}
    .mf-network-profile-bio{color:#ddd;font-size:14px;line-height:1.6;margin-top:8px;white-space:pre-wrap}
    .mf-network-section-title{font-size:18px;font-weight:800;margin:22px 0 10px}
    .mf-network-divider{border:0;border-top:1px solid #303036;margin:16px 0}
    .mf-profile-cover{width:100%;height:190px;object-fit:cover;border-radius:12px;background:#25252b}
    .mf-profile-avatar{width:112px;height:112px;border-radius:50%;object-fit:cover;background:#29292f;border:4px solid #121215;margin-top:-55px;position:relative}
    .mf-profile-placeholder{width:112px;height:112px;border-radius:50%;background:#29292f;border:4px solid #121215;margin-top:-55px;position:relative;display:flex;align-items:center;justify-content:center;font-size:38px;color:#ff963d;font-weight:900}
    .mf-profile-name{font-size:24px;font-weight:900;margin-top:10px}
    .mf-profile-label{display:block;font-size:13px;color:#ff963d;margin-top:12px}
    .mf-profile-preview{white-space:pre-wrap;line-height:1.6;color:#ddd}
    .mf-profile-activity-tabs{display:flex;gap:8px;border-bottom:1px solid #303036;padding-bottom:12px;margin-bottom:14px}
    .mf-profile-activity-tabs button{flex:1;background:#222228;color:#ddd}
    .mf-profile-activity-tabs button.active{background:#ff7200;color:white}
    .mf-profile-activity-feed{min-height:50px}
    .mf-profile-share{background:#19191d;border:1px solid #303036;border-radius:12px;padding:14px;margin-top:14px}
    .mf-profile-share-title{font-weight:800;margin-bottom:5px}
    .mf-profile-share-buttons{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .mf-profile-share-buttons button{background:#29292f;color:#fff}
    .mf-profile-share-buttons .mf-share-copy{background:#ff7200;color:white}
    .mf-profile-share-status{font-size:12px;color:#ff963d;margin-top:9px;min-height:16px}
    .mf-post-share-panel{display:none;background:#19191d;border:1px solid #303036;border-radius:12px;padding:13px;margin-top:12px}
    .mf-post-share-panel.open{display:block}
    .mf-post-share-title{font-weight:800;margin-bottom:5px}
    .mf-post-share-buttons{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .mf-post-share-buttons button{background:#29292f;color:#fff}
    .mf-post-share-buttons button.mf-post-share-copy{background:#ff7200;color:#fff}
    .mf-post-share-status{font-size:12px;color:#ff963d;margin-top:9px;min-height:16px}
    .mf-chat-row{display:flex;gap:12px;align-items:center;padding:13px 4px;border-bottom:1px solid #303036;cursor:pointer}
    .mf-chat-row:hover{background:#19191d}
    .mf-chat-row-info{flex:1;min-width:0}
    .mf-chat-row-name{font-weight:800}
    .mf-chat-preview{color:#a1a1aa;font-size:13px;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mf-chat-time{font-size:11px;color:#a1a1aa}
    .mf-chat-window{display:flex;flex-direction:column;min-height:55vh}
    .mf-chat-messages{display:flex;flex-direction:column;gap:10px;padding:12px 0;flex:1}
    .mf-chat-bubble{max-width:82%;padding:11px 14px;border-radius:14px;background:#222228;align-self:flex-start;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}
    .mf-chat-bubble.mine{background:#713300;align-self:flex-end}
    .mf-chat-time-small{font-size:10px;color:#c4c4c9;margin-top:5px}
    .mf-chat-compose{display:flex;gap:8px;align-items:flex-end;border-top:1px solid #303036;padding-top:12px}
    .mf-chat-compose textarea{min-height:48px;max-height:120px;margin:0;flex:1}
    .mf-chat-compose button{min-height:48px}
    .mf-post-person{display:flex;gap:12px;align-items:center;cursor:pointer;min-width:0}
    .mf-post-person:hover .mf-network-profile-name{color:#ff963d}
    .mf-post-like-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:13px;padding-top:12px;border-top:1px solid #303036}
    .mf-like-button,.mf-social-button{background:#222228;color:#ddd}
    .mf-like-button.liked,.mf-social-button.selected{background:#382719;color:#ff963d}
    .mf-social-count{font-size:12px;color:#a1a1aa}
    .mf-comments-panel{display:none;margin-top:12px;padding-top:12px;border-top:1px solid #303036}
    .mf-comments-panel.open{display:block}
    .mf-comment{padding:10px 0;border-bottom:1px solid #29292f;font-size:13px;line-height:1.5}
    .mf-comment strong{color:#ff963d}
    .mf-comment-compose{display:flex;gap:8px;align-items:center;margin-top:10px}
    .mf-comment-compose input{flex:1!important;margin:0!important;min-width:0}
    .mf-comment-compose button{white-space:nowrap}

    .mf-create-post-fab{position:fixed!important;right:22px!important;bottom:24px!important;z-index:10001!important;width:60px!important;height:60px!important;min-width:60px!important;padding:0!important;border-radius:50%!important;background:#ff7200!important;color:#fff!important;font-size:34px!important;font-weight:400!important;line-height:1!important;display:flex!important;align-items:center!important;justify-content:center!important;box-shadow:0 8px 28px #ff720077!important}
    .mf-create-post-fab:active{transform:scale(.95)}
    .mf-create-post-modal{display:none;position:fixed;inset:0;z-index:10002;background:#000c;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
    .mf-create-post-modal.open{display:flex}
    .mf-create-post-dialog{width:100%;max-width:520px;max-height:85vh;overflow-y:auto;background:#121215;border:1px solid #303036;border-radius:17px;padding:18px;box-sizing:border-box;box-shadow:0 18px 55px #0009}
    .mf-create-post-modal-header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:15px;font-size:18px;font-weight:800}
    .mf-create-post-close{background:#29292f!important;color:white!important;font-size:20px!important;padding:8px 12px!important}
    .mf-create-post-dialog .mf-network-card{margin:0;padding:0;border:0;background:transparent}
    .mf-create-post-dialog textarea{min-height:130px}

    .mf-network-launcher{position:fixed!important;right:22px!important;bottom:22px!important;left:auto!important;z-index:9998!important;display:flex!important;align-items:center!important;gap:10px!important;background:#ff7200!important;color:#fff!important;border:0!important;border-radius:999px!important;padding:15px 22px!important;font-size:14px!important;font-weight:850!important;box-shadow:0 10px 32px #ff720066!important;cursor:pointer!important}
    .mf-network-launcher-badge,.mf-tab-unread-badge{min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;align-items:center;justify-content:center;border-radius:20px;background:#fff;color:#e85e00;font-size:11px;font-weight:900}
    .mf-network-launcher-badge{display:none}
    .mf-tab-unread-badge{display:inline-flex;margin-left:5px;background:#ff7200;color:white}
    .mf-message-notification{position:fixed;top:18px;right:18px;z-index:10005;width:calc(100vw - 36px);max-width:350px;box-sizing:border-box;padding:15px;background:#18181b;color:#fff;border:1px solid #ff7200;border-radius:14px;box-shadow:0 12px 38px #0009;cursor:pointer;font-family:Arial,sans-serif}
    .mf-message-notification strong{display:block;color:#ff963d;margin-bottom:6px}
    .mf-message-notification p{margin:0;font-size:13px;line-height:1.5;color:#eee;overflow-wrap:anywhere}
    .mf-message-notification small{display:block;margin-top:9px;color:#ff963d;font-size:11px}
    .mf-social-notification{display:block;width:100%;box-sizing:border-box;text-align:left;background:#19191d;color:#eee;border:1px solid #303036;border-radius:12px;padding:14px;margin:9px 0;line-height:1.5}
    .mf-social-notification.unread{border-color:#ff7200;background:#21170f}
    .mf-social-notification strong{color:#ff963d}
    .mf-social-notification span{display:block;margin-top:3px}
    .mf-social-notification small{display:block;color:#a1a1aa;margin-top:7px;font-size:11px}
    .mf-notification-empty{padding:20px 8px;text-align:center;color:#a1a1aa;line-height:1.6}

    .mf-opportunity-card{background:#121215;border:1px solid #303036;border-radius:14px;padding:16px;margin:13px 0}
    .mf-opportunity-title{font-size:17px;font-weight:850;line-height:1.4;margin-bottom:8px}
    .mf-opportunity-category{display:inline-block;color:#ff963d;background:#382719;padding:6px 9px;border-radius:20px;font-size:11px;font-weight:800;margin-bottom:9px}
    .mf-opportunity-meta{display:flex;flex-wrap:wrap;gap:12px;color:#a1a1aa;font-size:12px;margin:9px 0}
    .mf-opportunity-description{color:#ddd;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0}
    .mf-opportunity-status{font-size:11px;color:#ff963d;font-weight:800}
    .mf-opportunity-modal{display:none;position:fixed;inset:0;z-index:10003;background:#000d;align-items:center;justify-content:center;padding:14px;box-sizing:border-box}
    .mf-opportunity-modal.open{display:flex}
    .mf-opportunity-dialog{width:100%;max-width:600px;max-height:88vh;overflow-y:auto;background:#121215;border:1px solid #303036;border-radius:16px;padding:18px;box-sizing:border-box}
    .mf-opportunity-modal-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
    .mf-opportunity-modal-head h3{margin:0;font-size:18px}
    .mf-opportunity-dialog label{display:block;color:#ff963d;font-size:13px;margin-top:12px}
    .mf-opportunity-dialog textarea{min-height:110px}
    .mf-opportunity-contact{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
    .mf-opportunity-contact a{display:inline-block;background:#29292f;color:#ff963d;padding:10px 13px;border-radius:9px;text-decoration:none;font-size:13px;font-weight:700}
    .mf-opportunity-empty{text-align:center;padding:28px 12px;color:#a1a1aa;line-height:1.6}
    @media(max-width:600px){
      .mf-network{padding:12px;padding-bottom:100px}.mf-network-title{font-size:19px}
      .mf-profile-cover{height:140px}.mf-network-top-actions{gap:5px}
      .mf-network-back{padding:9px 11px!important}.mf-chat-bubble{max-width:90%}
      .mf-network-launcher{right:14px!important;bottom:14px!important;padding:13px 17px!important}
      .mf-message-notification{top:12px;right:12px;width:calc(100vw - 24px)}
      .mf-post-like-row button{padding:9px 10px;font-size:12px}
      .mf-profile-share-buttons button{flex:1 1 42%;min-width:100px}
      .mf-post-share-buttons button{flex:1 1 42%;min-width:100px}
      .mf-create-post-fab{right:17px!important;bottom:18px!important;width:56px!important;height:56px!important;min-width:56px!important}
      .mf-create-post-dialog{padding:14px;max-height:88vh}
      .mf-opportunity-dialog{padding:14px}
    }
  `;
  document.head.appendChild(style);

  const opportunityCategories=[
    "Jobs & Careers",
    "Freelance & Services",
    "Business Partnerships",
    "Investment Opportunities",
    "Startup Opportunities",
    "Internships & Volunteering",
    "Projects & Collaborations"
  ];

  const network = {
    overlay:null,selectedFile:null,activeSection:"Home",
    navigationHistory:[],viewingProfileId:null,chatUserId:null,
    profileActivityType:"posts",
    previousBodyOverflow:"",historyActive:false,handlingPopState:false,
    notificationChannel:null,notificationUserId:null,
    notificationSeen:new Set(),notificationToastTimer:null,
    notificationAuthSubscription:null,
    sharedProfileHandled:false,
    sharedPostHandled:false,
    opportunityItems:[],
    opportunityProfiles:{},
    opportunityEditingId:null,

    escape(value){
      return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    },
    client(){return window.MF?.sb?.()},
    user(){return window.MF?.user?.()},

    profileShareUrl(profileId){
      const url=new URL(window.location.href);
      url.searchParams.delete("mf_post");
      url.searchParams.set("mf_profile",profileId);
      url.hash="";
      return url.toString();
    },
    postShareUrl(postId){
      const url=new URL(window.location.href);
      url.searchParams.delete("mf_profile");
      url.searchParams.set("mf_post",postId);
      url.hash="";
      return url.toString();
    },
    async copyText(text){
      try{
        if(navigator.clipboard&&window.isSecureContext){
          await navigator.clipboard.writeText(text);
          return true;
        }
      }catch(error){console.warn("Clipboard API unavailable:",error);}
      try{
        const field=document.createElement("textarea");
        field.value=text;
        field.setAttribute("readonly","");
        field.style.position="fixed";
        field.style.opacity="0";
        field.style.left="-9999px";
        document.body.appendChild(field);
        field.select();
        field.setSelectionRange(0,field.value.length);
        const copied=document.execCommand("copy");
        field.remove();
        return copied;
      }catch(error){
        console.warn("Copy fallback failed:",error);
        return false;
      }
    },
    async copyProfileLink(profileId){
      const url=this.profileShareUrl(profileId);
      const copied=await this.copyText(url);
      const status=this.overlay?.querySelector("#mfProfileShareStatus");
      if(status)status.textContent=copied?"Profile link copied!":"Could not copy automatically. You can copy the link below.";
      if(!copied)prompt("Copy your MarketFlow profile link:",url);
    },
    shareProfile(platform,profile){
      const url=this.profileShareUrl(profile.id);
      const name=profile.full_name||"MarketFlow member";
      const text=`Connect with ${name} on MarketFlow Network.`;
      const encodedUrl=encodeURIComponent(url);
      const encodedText=encodeURIComponent(text);
      let shareUrl="";
      if(platform==="whatsapp")shareUrl=`https://wa.me/?text=${encodeURIComponent(text+" "+url)}`;
      if(platform==="facebook")shareUrl=`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
      if(platform==="x")shareUrl=`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`;
      if(platform==="telegram")shareUrl=`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
      if(platform==="native"){
        if(navigator.share){
          navigator.share({title:`${name} | MarketFlow`,text,url})
            .then(()=>{const status=this.overlay?.querySelector("#mfProfileShareStatus");if(status)status.textContent="Share menu opened.";})
            .catch(error=>{if(error?.name!=="AbortError")console.warn("Native sharing failed:",error);});
        }else{
          this.copyProfileLink(profile.id);
        }
        return;
      }
      if(shareUrl)window.open(shareUrl,"_blank","noopener,noreferrer");
    },

    togglePostShare(postId){
      const panel=this.overlay?.querySelector(`[data-post-share-panel="${postId}"]`);
      if(!panel)return;
      panel.classList.toggle("open");
    },
    async copyPostLink(postId){
      const url=this.postShareUrl(postId);
      const copied=await this.copyText(url);
      const status=this.overlay?.querySelector(`[data-post-share-status="${postId}"]`);
      if(status)status.textContent=copied?"Post link copied!":"Could not copy automatically. You can copy the link below.";
      if(!copied)prompt("Copy this MarketFlow post link:",url);
    },
    sharePost(platform,post){
      const url=this.postShareUrl(post.id);
      const text="Check out this post on MarketFlow Network.";
      const encodedUrl=encodeURIComponent(url);
      const encodedText=encodeURIComponent(text);
      const status=this.overlay?.querySelector(`[data-post-share-status="${post.id}"]`);
      let shareUrl="";
      if(platform==="whatsapp")shareUrl=`https://wa.me/?text=${encodeURIComponent(text+" "+url)}`;
      if(platform==="facebook")shareUrl=`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
      if(platform==="x")shareUrl=`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`;
      if(platform==="telegram")shareUrl=`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
      if(platform==="native"){
        if(navigator.share){
          navigator.share({title:"MarketFlow post",text,url})
            .then(()=>{if(status)status.textContent="Share menu opened.";})
            .catch(error=>{if(error?.name!=="AbortError")console.warn("Native post sharing failed:",error);});
        }else{
          this.copyPostLink(post.id);
        }
        return;
      }
      if(shareUrl)window.open(shareUrl,"_blank","noopener,noreferrer");
    },

    openCreatePost(){
      const modal=this.overlay?.querySelector("#mfCreatePostModal");
      const input=this.overlay?.querySelector("#mfPostText");
      if(!modal)return;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden","false");
      document.body.style.overflow="hidden";
      setTimeout(()=>input?.focus(),100);
    },
    closeCreatePost(){
      const modal=this.overlay?.querySelector("#mfCreatePostModal");
      if(!modal)return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden","true");
      document.body.style.overflow="hidden";
    },

    async tryOpenSharedProfile(){
      if(this.sharedProfileHandled)return;
      const params=new URLSearchParams(window.location.search);
      const profileId=params.get("mf_profile");
      const user=this.user();
      if(!profileId||!user)return;
      this.sharedProfileHandled=true;
      try{
        if(!this.overlay)await this.open();
        this.navigationHistory=[];
        this.chatUserId=null;
        this.viewingProfileId=profileId;
        this.activeSection="My Profile";
        await this.render();
      }catch(error){
        this.sharedProfileHandled=false;
        console.error("Could not open shared profile:",error);
      }
    },
    async tryOpenSharedPost(){
      if(this.sharedPostHandled)return;
      const params=new URLSearchParams(window.location.search);
      const postId=params.get("mf_post");
      const user=this.user();
      if(!postId||!user)return;
            this.sharedPostHandled=true;
      try{
        // Consume the shared-post link so background checks
        // cannot reopen it after the user leaves Network.
        const cleanUrl=new URL(window.location.href);
        cleanUrl.searchParams.delete("mf_post");
        window.history.replaceState(
          window.history.state,
          "",
          cleanUrl.toString()
        );

        if(!this.overlay)await this.open();
        this.navigationHistory=[];
        this.chatUserId=null;
        this.viewingProfileId=null;
        this.activeSection="Home";
        await this.render();
        const sb=this.client();
        const feed=this.overlay?.querySelector("#mfFeed");
        if(!sb||!feed)throw new Error("The post feed is unavailable.");
        feed.textContent="Opening shared post...";
        const {data:post,error}=await sb.from("posts").select("*").eq("id",postId).maybeSingle();
        if(error)throw error;
        if(!post){
          feed.innerHTML='<p class="mf-network-muted">This post could not be found. It may have been deleted or may not be available to your account.</p>';
          return;
        }
        await this.renderPostCollection([post],feed);
        requestAnimationFrame(()=>{
          const card=feed.querySelector(`[data-post-card="${postId}"]`);
          if(card)card.scrollIntoView({behavior:"smooth",block:"start"});
        });
      }catch(error){
        console.error("Could not open shared post:",error);
        const feed=this.overlay?.querySelector("#mfFeed");
        if(feed)feed.textContent="Could not open this post: "+error.message;
        // Do not automatically retry a failed shared-post opening.
      }
    },

    pushHistory(){
      try{history.pushState({marketFlowNetwork:true,depth:this.navigationHistory.length},"","#marketflow-network");this.historyActive=true;}
      catch(e){console.warn(e);}
    },
    async handleDeviceBack(){
      if(!this.overlay||this.handlingPopState)return;
      this.handlingPopState=true;
      if(this.navigationHistory.length){
        const p=this.navigationHistory.pop();
        this.activeSection=p.section;this.viewingProfileId=p.profileId||null;this.chatUserId=p.chatUserId||null;
        await this.render();
      }else this.close(false);
      this.handlingPopState=false;
    },
    async open(){
      if(!this.overlay){
        this.previousBodyOverflow=document.body.style.overflow;
        document.body.style.overflow="hidden";
        this.overlay=document.createElement("div");
        this.overlay.className="mf-network-overlay";
        document.body.appendChild(this.overlay);
        if(!this.backListener){this.backListener=()=>this.handleDeviceBack();window.addEventListener("popstate",this.backListener);}
      }
      this.activeSection="Home";this.navigationHistory=[];this.viewingProfileId=null;this.chatUserId=null;
      this.pushHistory();await this.render();
    },
    close(useHistory=true){
      if(!this.overlay)return;
      this.overlay.remove();this.overlay=null;document.body.style.overflow=this.previousBodyOverflow;
      this.navigationHistory=[];this.viewingProfileId=null;this.chatUserId=null;
      if(useHistory&&history.state?.marketFlowNetwork){this.handlingPopState=true;history.back();setTimeout(()=>this.handlingPopState=false,100);}
      this.historyActive=false;
    },
    saveNavigation(){
      this.navigationHistory.push({section:this.activeSection,profileId:this.viewingProfileId,chatUserId:this.chatUserId});
      this.pushHistory();
    },
    async navigate(section){
      if(this.activeSection===section)return;
      this.saveNavigation();this.viewingProfileId=null;this.chatUserId=null;this.activeSection=section;
      await this.render();
    },
    async goBack(){
      if(this.navigationHistory.length&&history.state?.marketFlowNetwork)history.back();
      else if(this.navigationHistory.length){
        const p=this.navigationHistory.pop();this.activeSection=p.section;this.viewingProfileId=p.profileId||null;this.chatUserId=p.chatUserId||null;await this.render();
      }else this.close();
    },

    async render(){
      if(!this.overlay)return;
      this.selectedFile=null;
      const user=this.user();
      const sections = [
  "Home",
  "Discover",
  "Connections",
  "My Profile",
  "Messages",
  "Notifications",
  "Bookmarks",
  "Opportunities",
  "Businesses"
];

const sectionIconIds = {
  "Home": "mfi-home",
  "Discover": "mfi-globe",
  "Connections": "mfi-users",
  "My Profile": "mfi-user",
  "Messages": "mfi-message",
  "Notifications": "mfi-bell",
  "Bookmarks": "mfi-bookmark",
  "Opportunities": "mfi-briefcase",
  "Businesses": "mfi-store"
};
      this.overlay.innerHTML=`
        <div class="mf-network">
          <div class="mf-network-top">
            <div class="mf-network-title">MarketFlow <span>Network</span></div>
            <div class="mf-network-top-actions"><button class="mf-network-back" id="mfBack">← Back</button><button class="mf-network-close" id="mfClose">✕</button></div>
          </div>
          <div class="mf-network-tabs">
            ${sections.map(s=>`
  <button
    data-section="${s}"
    class="${this.activeSection===s?"active":""}"
    title="${s}"
    aria-label="${s}"
    aria-current="${this.activeSection===s?"page":"false"}"
  >
    <svg class="mf-network-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
      <use href="#${sectionIconIds[s]}"></use>
    </svg>
    <span class="mf-network-tab-label">${s}</span>
    ${s==="Messages"?'<span class="mf-tab-unread-badge" id="mfMessagesBadge" style="display:none">0</span>':""}
    ${s==="Notifications"?'<span class="mf-tab-unread-badge" id="mfNotificationsBadge" style="display:none">0</span>':""}
  </button>
`).join("")}
          </div>
          <div id="mfNetworkContent">
            ${!user?`<div class="mf-network-card">Please sign in to use MarketFlow Network.</div>`:
            this.activeSection==="Home"?`
              <div class="mf-network-card"><b>Your Home Feed</b><div class="mf-network-muted">Posts shared by the MarketFlow community</div><div id="mfFeed" class="mf-network-status">Loading posts...</div><button class="mf-dark" id="mfRefresh">Refresh feed</button></div>
              <div id="mfCreatePostModal" class="mf-create-post-modal" aria-hidden="true">
                <div class="mf-create-post-dialog" role="dialog" aria-modal="true" aria-labelledby="mfCreatePostTitle">
                  <div class="mf-create-post-modal-header"><span id="mfCreatePostTitle">Create a post</span><button class="mf-create-post-close" id="mfCloseCreatePost" aria-label="Close">✕</button></div>
                  <div class="mf-network-card">
                    <textarea id="mfPostText" placeholder="What would you like to share?"></textarea>
                    <div id="mfFileName" class="mf-network-muted">No photo or video selected</div>
                    <div class="mf-network-actions"><button class="mf-dark" id="mfPhoto">📷 Photo</button><button class="mf-dark" id="mfVideo">🎥 Video</button><button class="mf-orange" id="mfPublish">Publish</button></div>
                    <input id="mfPhotoInput" type="file" accept="image/*"><input id="mfVideoInput" type="file" accept="video/*">
                  </div>
                </div>
              </div>
              <button class="mf-create-post-fab" id="mfCreatePostFab" aria-label="Create a post" title="Create a post">+</button>`:
            this.activeSection==="Discover"?`
              <div class="mf-network-card"><h3>Discover people</h3><p class="mf-network-muted">Find professionals, entrepreneurs, students and business owners.</p><input type="search" id="mfMemberSearch" placeholder="Search members by name..."><div id="mfDiscoverResults" class="mf-network-status">Finding members...</div></div>
              <div class="mf-network-section-title">Connection requests</div><div id="mfIncomingRequests" class="mf-network-status">Loading requests...</div>`:
            this.activeSection==="Connections"?`<div class="mf-network-card"><h3>Your connections</h3><div id="mfConnectionsList" class="mf-network-status">Loading connections...</div></div>`:
            this.activeSection==="My Profile"?`<div id="mfMyProfile" class="mf-network-status">Loading profile...</div>`:
            this.activeSection==="Messages"?`<div class="mf-network-card"><div id="mfMessagesArea" class="mf-network-status">Loading messages...</div></div>`:
            this.activeSection==="Notifications"?`
              <div class="mf-network-card"><h3>Your Notifications</h3><p class="mf-network-muted">Likes, comments, reposts and connection activity.</p>
                <div class="mf-network-actions"><button class="mf-dark" id="mfMarkAllNotifications">Mark all as read</button><button class="mf-dark" id="mfRefreshNotifications">Refresh</button></div>
                <div id="mfNotificationsList" class="mf-network-status">Loading notifications...</div>
              </div>`:
            this.activeSection==="Bookmarks"?`<div class="mf-network-card"><h3>Your Bookmarks</h3><p class="mf-network-muted">Posts you've saved for later.</p><div id="mfBookmarksFeed" class="mf-network-status">Loading bookmarks...</div></div>`:
            this.activeSection==="Opportunities"?`
              <div class="mf-network-card">
                <h3>Discover Opportunities</h3>
                <p class="mf-network-muted">Find jobs, clients, partners, investments, internships and projects across MarketFlow.</p>
                <button class="mf-orange" id="mfCreateOpportunity">＋ Post an Opportunity</button>
                <hr class="mf-network-divider">
                <label class="mf-profile-label">Search opportunities</label>
                <input type="search" id="mfOpportunitySearch" placeholder="Search titles, descriptions or keywords...">
                <label class="mf-profile-label">Category</label>
                <select id="mfOpportunityCategory">
                  <option value="">All categories</option>
                  ${opportunityCategories.map(c=>`<option value="${this.escape(c)}">${this.escape(c)}</option>`).join("")}
                </select>
                <label class="mf-profile-label">Location</label>
                <input type="search" id="mfOpportunityLocation" placeholder="Enter a city, country or Remote">
                <div class="mf-network-actions"><button class="mf-dark" id="mfClearOpportunityFilters">Clear filters</button><button class="mf-dark" id="mfRefreshOpportunities">Refresh</button></div>
              </div>
              <div id="mfOpportunityResults" class="mf-network-status">Loading opportunities...</div>
              <div id="mfOpportunityModal" class="mf-opportunity-modal" aria-hidden="true">
                <div class="mf-opportunity-dialog" role="dialog" aria-modal="true"><div id="mfOpportunityModalContent"></div></div>
              </div>`:
            `<div class="mf-network-card"><h3>${this.escape(this.activeSection)}</h3><p class="mf-network-muted">This section is being developed. Use the Back button to return.</p><button class="mf-orange" id="mfBackHome">Back to Home</button></div>`}
          </div>
        </div>`;
      this.overlay.querySelector("#mfClose").onclick=()=>this.close();
      this.overlay.querySelector("#mfBack").onclick=()=>this.goBack();
      this.overlay.querySelectorAll("[data-section]").forEach(b=>b.onclick=()=>this.navigate(b.dataset.section));
      if(!user)return;
      if(this.activeSection==="Home"){
        const photo=this.overlay.querySelector("#mfPhotoInput"),video=this.overlay.querySelector("#mfVideoInput");
        this.overlay.querySelector("#mfPhoto").onclick=()=>photo.click();
        this.overlay.querySelector("#mfVideo").onclick=()=>video.click();
        const updateFile=file=>{this.selectedFile=file||null;this.overlay.querySelector("#mfFileName").textContent=file?"Selected: "+file.name:"No photo or video selected";};
        photo.onchange=()=>{video.value="";updateFile(photo.files[0]);};
        video.onchange=()=>{photo.value="";updateFile(video.files[0]);};
        this.overlay.querySelector("#mfPublish").onclick=()=>this.publish();
        this.overlay.querySelector("#mfRefresh").onclick=()=>this.loadFeed();
        this.overlay.querySelector("#mfCreatePostFab").onclick=()=>this.openCreatePost();
        this.overlay.querySelector("#mfCloseCreatePost").onclick=()=>this.closeCreatePost();
        const createModal=this.overlay.querySelector("#mfCreatePostModal");
        createModal.onclick=event=>{if(event.target===createModal)this.closeCreatePost();};
        createModal.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();this.closeCreatePost();}});
        await this.loadFeed();
      }
      if(this.activeSection==="Discover"){
        const search=this.overlay.querySelector("#mfMemberSearch");
        search.oninput=()=>this.loadDiscover(search.value);
        await this.loadDiscover("");await this.loadIncomingRequests();
      }
      if(this.activeSection==="Connections")await this.loadConnections();
      if(this.activeSection==="My Profile")await this.loadMyProfile();
      if(this.activeSection==="Messages")await this.loadMessages();
      if(this.activeSection==="Notifications"){
        this.overlay.querySelector("#mfMarkAllNotifications").onclick=()=>this.markAllSocialNotificationsRead();
        this.overlay.querySelector("#mfRefreshNotifications").onclick=()=>this.loadSocialNotifications();
        await this.loadSocialNotifications();
      }
      if(this.activeSection==="Bookmarks")await this.loadBookmarks();
      if(this.activeSection==="Opportunities"){
        const search=this.overlay.querySelector("#mfOpportunitySearch");
        const category=this.overlay.querySelector("#mfOpportunityCategory");
        const location=this.overlay.querySelector("#mfOpportunityLocation");
        const filter=()=>this.renderOpportunities();
        search.oninput=filter;category.onchange=filter;location.oninput=filter;
        this.overlay.querySelector("#mfCreateOpportunity").onclick=()=>this.openOpportunityForm();
        this.overlay.querySelector("#mfRefreshOpportunities").onclick=()=>this.loadOpportunities();
        this.overlay.querySelector("#mfClearOpportunityFilters").onclick=()=>{
          search.value="";category.value="";location.value="";this.renderOpportunities();
        };
        const modal=this.overlay.querySelector("#mfOpportunityModal");
        modal.onclick=event=>{if(event.target===modal)this.closeOpportunityModal();};
        await this.loadOpportunities();
      }
      const backHome=this.overlay.querySelector("#mfBackHome");
      if(backHome)backHome.onclick=()=>this.navigate("Home");
      await this.updateUnreadMessageCount();
      await this.updateSocialNotificationCount();
    },

    async loadOpportunities(){
      const sb=this.client(),box=this.overlay?.querySelector("#mfOpportunityResults");
      if(!sb||!box)return;
      box.textContent="Loading opportunities...";
      try{
        const {data:items,error}=await sb.from("opportunities").select("*").order("created_at",{ascending:false});
        if(error)throw error;
        this.opportunityItems=items||[];
        const ids=[...new Set(this.opportunityItems.map(x=>x.user_id).filter(Boolean))];
        this.opportunityProfiles={};
        if(ids.length){
          const {data:profiles,error:profileError}=await sb.from("profiles")
            .select("id,full_name,headline,avatar_url").in("id",ids);
          if(profileError)throw profileError;
          (profiles||[]).forEach(p=>this.opportunityProfiles[p.id]=p);
        }
        this.renderOpportunities();
      }catch(error){
        console.error("Could not load opportunities:",error);
        box.textContent="Could not load opportunities: "+error.message;
      }
    },
    renderOpportunities(){
      const box=this.overlay?.querySelector("#mfOpportunityResults");
      if(!box)return;
      const search=(this.overlay.querySelector("#mfOpportunitySearch")?.value||"").trim().toLowerCase();
      const category=this.overlay.querySelector("#mfOpportunityCategory")?.value||"";
      const location=(this.overlay.querySelector("#mfOpportunityLocation")?.value||"").trim().toLowerCase();
      const items=this.opportunityItems.filter(item=>{
        const text=[item.title,item.description,item.requirements,item.location].join(" ").toLowerCase();
        if(search&&!text.includes(search))return false;
        if(category&&item.category!==category)return false;
        if(location&&!(item.location||"").toLowerCase().includes(location))return false;
        return true;
      });
      if(!items.length){
        box.innerHTML='<div class="mf-opportunity-empty">No opportunities match these filters yet.<br>Try another search or publish an opportunity of your own.</div>';
        return;
      }
      const user=this.user();
      box.innerHTML=items.map(item=>{
        const profile=this.opportunityProfiles[item.user_id]||{};
        const own=user?.id===item.user_id;
        const expired=item.expires_at&&new Date(item.expires_at)<=new Date();
        const status=item.status==="closed"?"Closed":expired?"Expired":"Active";
        return `<article class="mf-opportunity-card">
          <div class="mf-opportunity-category">${this.escape(item.category)}</div>
          <div class="mf-opportunity-title">${this.escape(item.title)}</div>
          <div class="mf-opportunity-meta">
            <span>📍 ${this.escape(item.location||"Location not specified")}</span>
            <span>👤 ${this.escape(profile.full_name||"MarketFlow member")}</span>
          </div>
          <div class="mf-opportunity-description">${this.escape((item.description||"").slice(0,230))}${(item.description||"").length>230?"…":""}</div>
          <div class="mf-opportunity-meta">
            <span>Posted ${this.escape(new Date(item.created_at).toLocaleDateString())}</span>
            <span class="mf-opportunity-status">${status}</span>
          </div>
          <div class="mf-network-actions">
            <button class="mf-orange" data-opportunity-view="${this.escape(item.id)}">View Details</button>
            ${own?`<button class="mf-dark" data-opportunity-edit="${this.escape(item.id)}">Edit</button>
              <button class="mf-dark" data-opportunity-toggle="${this.escape(item.id)}">${item.status==="closed"?"Reopen":"Close"}</button>
              <button class="mf-delete" data-opportunity-delete="${this.escape(item.id)}">Delete</button>`:
              `<button class="mf-dark" data-opportunity-report="${this.escape(item.id)}">Report</button>`}
          </div>
        </article>`;
      }).join("");
      box.querySelectorAll("[data-opportunity-view]").forEach(b=>b.onclick=()=>this.openOpportunityDetails(b.dataset.opportunityView));
      box.querySelectorAll("[data-opportunity-edit]").forEach(b=>b.onclick=()=>this.openOpportunityForm(b.dataset.opportunityEdit));
      box.querySelectorAll("[data-opportunity-toggle]").forEach(b=>b.onclick=()=>this.toggleOpportunityStatus(b.dataset.opportunityToggle));
      box.querySelectorAll("[data-opportunity-delete]").forEach(b=>b.onclick=()=>this.deleteOpportunity(b.dataset.opportunityDelete));
      box.querySelectorAll("[data-opportunity-report]").forEach(b=>b.onclick=()=>this.reportOpportunity(b.dataset.opportunityReport));
    },
    openOpportunityModal(content){
      const modal=this.overlay?.querySelector("#mfOpportunityModal");
      const area=this.overlay?.querySelector("#mfOpportunityModalContent");
      if(!modal||!area)return;
      area.innerHTML=content;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden","false");
    },
    closeOpportunityModal(){
      const modal=this.overlay?.querySelector("#mfOpportunityModal");
      if(!modal)return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden","true");
      const area=this.overlay?.querySelector("#mfOpportunityModalContent");
      if(area)area.innerHTML="";
      this.opportunityEditingId=null;
    },
    openOpportunityForm(id=null){
      const user=this.user();
      if(!user)return alert("Please sign in to publish an opportunity.");
      const item=id?this.opportunityItems.find(x=>x.id===id):null;
      if(id&&!item)return;
      if(item&&item.user_id!==user.id)return alert("You can only edit your own opportunities.");
      this.opportunityEditingId=id;
      const dateValue=item?.expires_at?new Date(item.expires_at).toISOString().slice(0,10):"";
      this.openOpportunityModal(`
        <div class="mf-opportunity-modal-head">
          <h3>${item?"Edit opportunity":"Post an opportunity"}</h3>
          <button class="mf-dark" id="mfOpportunityClose">✕</button>
        </div>
        <p class="mf-network-muted">Share a genuine opportunity with the MarketFlow community. Be clear and provide accurate information.</p>
        <form id="mfOpportunityForm">
          <label>Opportunity title *</label>
          <input id="mfOppTitle" maxlength="150" minlength="5" required value="${this.escape(item?.title||"")}" placeholder="e.g. Business Development Executive">
          <label>Category *</label>
          <select id="mfOppCategory" required>
            ${opportunityCategories.map(c=>`<option value="${this.escape(c)}" ${item?.category===c?"selected":""}>${this.escape(c)}</option>`).join("")}
          </select>
          <label>Description *</label>
          <textarea id="mfOppDescription" maxlength="10000" minlength="10" required placeholder="Explain the opportunity, what it involves and who should apply...">${this.escape(item?.description||"")}</textarea>
          <label>Location</label>
          <input id="mfOppLocation" maxlength="200" value="${this.escape(item?.location||"")}" placeholder="City, Country or Remote">
          <label>Requirements or qualifications</label>
          <textarea id="mfOppRequirements" maxlength="5000" placeholder="List relevant requirements...">${this.escape(item?.requirements||"")}</textarea>
          <label>Application or opportunity link</label>
          <input id="mfOppUrl" type="url" maxlength="1000" value="${this.escape(item?.application_url||"")}" placeholder="https://example.com/apply">
          <label>Contact email</label>
          <input id="mfOppEmail" type="email" maxlength="254" value="${this.escape(item?.contact_email||"")}" placeholder="contact@example.com">
          <label>Contact phone</label>
          <input id="mfOppPhone" type="tel" maxlength="40" value="${this.escape(item?.contact_phone||"")}" placeholder="+234...">
          <label>Expiry date (optional)</label>
          <input id="mfOppExpiry" type="date" value="${this.escape(dateValue)}" min="${new Date().toISOString().slice(0,10)}">
          <div id="mfOppFormStatus" class="mf-network-muted"></div>
          <div class="mf-network-actions">
            <button class="mf-orange" type="submit" id="mfOppSave">${item?"Save Changes":"Publish Opportunity"}</button>
            <button class="mf-dark" type="button" id="mfOpportunityCancel">Cancel</button>
          </div>
        </form>`);
      this.overlay.querySelector("#mfOpportunityClose").onclick=()=>this.closeOpportunityModal();
      this.overlay.querySelector("#mfOpportunityCancel").onclick=()=>this.closeOpportunityModal();
      this.overlay.querySelector("#mfOpportunityForm").onsubmit=event=>{
        event.preventDefault();
        this.saveOpportunity();
      };
    },
    async saveOpportunity(){
      const sb=this.client(),user=this.user(),area=this.overlay?.querySelector("#mfOpportunityModalContent");
      if(!sb||!user||!area)return;
      const $=id=>area.querySelector("#"+id);
      const button=$("mfOppSave"),status=$("mfOppFormStatus");
      const title=$("mfOppTitle").value.trim();
      const description=$("mfOppDescription").value.trim();
      const category=$("mfOppCategory").value;
      const url=$("mfOppUrl").value.trim();
      const email=$("mfOppEmail").value.trim();
      const phone=$("mfOppPhone").value.trim();
      const expiry=$("mfOppExpiry").value;
      if(title.length<5||title.length>150){status.textContent="The title must be between 5 and 150 characters.";return;}
      if(description.length<10||description.length>10000){status.textContent="The description must be between 10 and 10,000 characters.";return;}
      if(!opportunityCategories.includes(category)){status.textContent="Choose a valid category.";return;}
      if(url&&!/^https?:\/\/.+/i.test(url)){status.textContent="The application link must begin with http:// or https://";return;}
      if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){status.textContent="Enter a valid contact email.";return;}
      let expiresAt=null;
      if(expiry){
        const d=new Date(expiry+"T23:59:59");
        if(Number.isNaN(d.getTime())||d<=new Date()){status.textContent="Choose an expiry date in the future.";return;}
        expiresAt=d.toISOString();
      }
      const values={
        title,category,description,
        location:$("mfOppLocation").value.trim()||null,
        requirements:$("mfOppRequirements").value.trim()||null,
        application_url:url||null,
        contact_email:email||null,
        contact_phone:phone||null,
        expires_at:expiresAt,
        updated_at:new Date().toISOString()
      };
      button.disabled=true;button.textContent="Saving...";
      status.textContent="Saving your opportunity...";
      try{
        let result;
        if(this.opportunityEditingId){
          result=await sb.from("opportunities").update(values)
            .eq("id",this.opportunityEditingId).eq("user_id",user.id);
        }else{
          result=await sb.from("opportunities").insert({...values,user_id:user.id,status:"active"});
        }
        if(result.error)throw result.error;
        this.closeOpportunityModal();
        await this.loadOpportunities();
      }catch(error){
        console.error("Could not save opportunity:",error);
        status.textContent="Could not save: "+error.message;
        button.disabled=false;button.textContent=this.opportunityEditingId?"Save Changes":"Publish Opportunity";
      }
    },
    async openOpportunityDetails(id){
      const item=this.opportunityItems.find(x=>x.id===id);
      if(!item)return;
      const profile=this.opportunityProfiles[item.user_id]||{};
      const user=this.user();
      const own=user?.id===item.user_id;
      const expired=item.expires_at&&new Date(item.expires_at)<=new Date();
      const closed=item.status==="closed"||expired;
      const links=[];
      if(item.application_url)links.push(`<a href="${this.escape(item.application_url)}" target="_blank" rel="noopener noreferrer">Open Application Link ↗</a>`);
      if(item.contact_email)links.push(`<a href="mailto:${this.escape(item.contact_email)}">Email Publisher</a>`);
      if(item.contact_phone)links.push(`<a href="tel:${this.escape(item.contact_phone)}">Call Publisher</a>`);
      this.openOpportunityModal(`
        <div class="mf-opportunity-modal-head"><h3>Opportunity Details</h3><button class="mf-dark" id="mfOpportunityClose">✕</button></div>
        <div class="mf-opportunity-category">${this.escape(item.category)}</div>
        <div class="mf-opportunity-title">${this.escape(item.title)}</div>
        <div class="mf-opportunity-meta">
          <span>📍 ${this.escape(item.location||"Location not specified")}</span>
          <span>Posted ${this.escape(new Date(item.created_at).toLocaleDateString())}</span>
        </div>
        <p class="mf-network-muted">Posted by ${this.escape(profile.full_name||"MarketFlow member")}${profile.headline?" · "+this.escape(profile.headline):""}</p>
        <div class="mf-opportunity-description">${this.escape(item.description)}</div>
        ${item.requirements?`<hr class="mf-network-divider"><h4>Requirements</h4><div class="mf-opportunity-description">${this.escape(item.requirements)}</div>`:""}
        <div class="mf-opportunity-meta"><span class="mf-opportunity-status">${closed?(item.status==="closed"?"This opportunity is closed.":"This opportunity has expired."):"This opportunity is active."}</span></div>
        <div class="mf-opportunity-contact">${links.join("")}</div>
        <div class="mf-network-actions">
          ${!own&&!closed?`<button class="mf-orange" id="mfOpportunityMessage">Message Publisher</button>`:""}
          ${own?`<button class="mf-orange" id="mfOpportunityEdit">Edit Opportunity</button>`:""}
          ${!own?`<button class="mf-dark" id="mfOpportunityReport">Report</button>`:""}
        </div>`);
      this.overlay.querySelector("#mfOpportunityClose").onclick=()=>this.closeOpportunityModal();
      const message=this.overlay.querySelector("#mfOpportunityMessage");
      if(message)message.onclick=()=>{this.closeOpportunityModal();this.openConversation(item.user_id);};
      const edit=this.overlay.querySelector("#mfOpportunityEdit");
      if(edit)edit.onclick=()=>this.openOpportunityForm(item.id);
      const report=this.overlay.querySelector("#mfOpportunityReport");
      if(report)report.onclick=()=>this.reportOpportunity(item.id);
    },
    async toggleOpportunityStatus(id){
      const sb=this.client(),user=this.user();
      const item=this.opportunityItems.find(x=>x.id===id);
      if(!sb||!user||!item||item.user_id!==user.id)return;
      const next=item.status==="closed"?"active":"closed";
      if(next==="closed"&&!confirm("Close this opportunity? Other members will no longer see it as active."))return;
      try{
        const {error}=await sb.from("opportunities").update({status:next,updated_at:new Date().toISOString()})
          .eq("id",id).eq("user_id",user.id);
        if(error)throw error;
        await this.loadOpportunities();
      }catch(error){alert("Could not update opportunity: "+error.message);}
    },
    async deleteOpportunity(id){
      const sb=this.client(),user=this.user();
      const item=this.opportunityItems.find(x=>x.id===id);
      if(!sb||!user||!item||item.user_id!==user.id)return;
      if(!confirm("Permanently delete this opportunity? This cannot be undone."))return;
      try{
        const {error}=await sb.from("opportunities").delete().eq("id",id).eq("user_id",user.id);
        if(error)throw error;
        await this.loadOpportunities();
      }catch(error){alert("Could not delete opportunity: "+error.message);}
    },
    async reportOpportunity(id){
      const sb=this.client(),user=this.user();
      if(!sb||!user)return alert("Please sign in to report an opportunity.");
      const reason=prompt("Why are you reporting this opportunity? Please explain briefly.");
      if(reason===null)return;
      if(!reason.trim())return alert("Please provide a reason for the report.");
      try{
        const {error}=await sb.from("support_requests").insert({
          user_id:user.id,
          request_type:"content_report",
          subject:"Opportunity report",
          message:"Reason: "+reason.trim(),
          reported_content_id:id
        });
        if(error)throw error;
        alert("Thank you. Your report has been submitted for review.");
      }catch(error){
        console.error("Opportunity report failed:",error);
        alert("Could not submit report: "+error.message);
      }
    },

    async uploadProfileImage(file,kind){
      const sb=this.client(),user=this.user();
      if(!file||!sb||!user)return null;
      if(!file.type.startsWith("image/"))throw new Error("Please select an image file.");
      if(file.size>5*1024*1024)throw new Error("Profile images must be smaller than 5 MB.");
      const ext=(file.name.split(".").pop()||"jpg").toLowerCase();
      const path=`${user.id}/profiles/${kind}-${Date.now()}.${ext}`;
      const {error}=await sb.storage.from("marketflow-media").upload(path,file,{upsert:false});
      if(error)throw error;
      return sb.storage.from("marketflow-media").getPublicUrl(path).data.publicUrl;
    },

    async loadMyProfile(){
      const sb=this.client(),user=this.user(),area=this.overlay?.querySelector("#mfMyProfile");
      if(!sb||!user||!area)return;
      const profileId=this.viewingProfileId||user.id,isOwn=profileId===user.id;
      try{const {data:p,error}=await sb.from("profiles").select("*").eq("id",profileId).single();if(error)throw error;this.showProfile(p,isOwn);}
      catch(e){console.error(e);area.textContent="Could not load profile: "+e.message;}
    },
    showProfile(p,isOwn=false){
      const area=this.overlay?.querySelector("#mfMyProfile");if(!area)return;
      const name=this.escape(p.full_name||"MarketFlow member"),initial=this.escape((p.full_name||"M").charAt(0).toUpperCase());
      this.profileActivityType="posts";
      area.innerHTML=`<div class="mf-network-card">
        ${p.cover_image_url?`<img class="mf-profile-cover" src="${this.escape(p.cover_image_url)}" alt="Cover image">`:`<div class="mf-profile-cover"></div>`}
        <div style="padding-left:12px">${p.avatar_url?`<img class="mf-profile-avatar" src="${this.escape(p.avatar_url)}" alt="Profile photo">`:`<div class="mf-profile-placeholder">${initial}</div>`}
        <div class="mf-profile-name">${name}</div><div>${this.escape(p.headline||"Add your professional headline")}</div>
        ${p.location?`<div class="mf-network-muted">📍 ${this.escape(p.location)}</div>`:""}</div>
        ${isOwn?`<div class="mf-network-actions"><button class="mf-orange" id="mfEditProfile">Edit Profile</button></div>`:`<div class="mf-network-actions"><button class="mf-orange" id="mfProfileMessage">Send Message</button></div>`}
        <div class="mf-profile-share"><div class="mf-profile-share-title">Share this profile</div><div class="mf-network-muted">Help people discover this MarketFlow member.</div>
          <div class="mf-profile-share-buttons"><button class="mf-share-copy" id="mfCopyProfileLink">Copy Profile Link</button><button data-share-platform="whatsapp">WhatsApp</button><button data-share-platform="facebook">Facebook</button><button data-share-platform="x">X</button><button data-share-platform="telegram">Telegram</button><button data-share-platform="native">More Options</button></div>
          <div id="mfProfileShareStatus" class="mf-profile-share-status"></div>
        </div>
        <hr class="mf-network-divider"><h3>About</h3><div class="mf-profile-preview">${this.escape(p.bio||"No biography added yet.")}</div>
        <hr class="mf-network-divider"><h3>Skills & Expertise</h3><div class="mf-profile-preview">${this.escape(p.skills||"Not added yet.")}</div>
        <hr class="mf-network-divider"><h3>Professional Experience</h3><div class="mf-profile-preview">${this.escape(p.experience||"Not added yet.")}</div>
        ${p.company?`<p><b>Company:</b> ${this.escape(p.company)}</p>`:""}
        ${p.website?`<p><b>Website:</b> <a href="${this.escape(p.website)}" target="_blank" rel="noopener noreferrer" style="color:#ff963d">${this.escape(p.website)}</a></p>`:""}</div>
        <div class="mf-network-card"><h3>Activity</h3><div class="mf-profile-activity-tabs"><button class="active" data-profile-activity="posts">Posts</button><button data-profile-activity="reposts">Reposts</button></div>
          <div id="mfProfileActivity" class="mf-profile-activity-feed mf-network-status">Loading activity...</div>
        </div>`;
      const edit=area.querySelector("#mfEditProfile");if(edit)edit.onclick=()=>this.editProfile(p);
      const message=area.querySelector("#mfProfileMessage");if(message)message.onclick=()=>this.openConversation(p.id);
      const copy=area.querySelector("#mfCopyProfileLink");if(copy)copy.onclick=()=>this.copyProfileLink(p.id);
      area.querySelectorAll("[data-share-platform]").forEach(button=>button.onclick=()=>this.shareProfile(button.dataset.sharePlatform,p));
      area.querySelectorAll("[data-profile-activity]").forEach(button=>{
        button.onclick=async()=>{
          this.profileActivityType=button.dataset.profileActivity;
          area.querySelectorAll("[data-profile-activity]").forEach(tab=>tab.classList.toggle("active",tab===button));
          await this.loadProfileActivity(p.id,this.profileActivityType);
        };
      });
      this.loadProfileActivity(p.id,"posts");
    },
    async loadProfileActivity(profileId,type="posts"){
      const sb=this.client(),feed=this.overlay?.querySelector("#mfProfileActivity");
      if(!sb||!feed)return;
      this.profileActivityType=type;
      feed.textContent=type==="posts"?"Loading posts...":"Loading reposts...";
      try{
        if(type==="posts"){
          const {data:posts,error}=await sb.from("posts").select("*").eq("user_id",profileId).order("created_at",{ascending:false}).limit(50);
          if(error)throw error;
          await this.renderPostCollection(posts||[],feed);
          return;
        }
        const {data:reposts,error}=await sb.from("post_reposts").select("post_id,created_at").eq("user_id",profileId).order("created_at",{ascending:false}).limit(50);
        if(error)throw error;
        if(!reposts?.length){feed.innerHTML='<p class="mf-network-muted">No reposts yet.</p>';return;}
        const ids=reposts.map(item=>item.post_id);
        const {data:posts,error:postError}=await sb.from("posts").select("*").in("id",ids);
        if(postError)throw postError;
        const postMap={};(posts||[]).forEach(post=>postMap[post.id]=post);
        const orderedPosts=ids.map(id=>postMap[id]).filter(Boolean);
        await this.renderPostCollection(orderedPosts,feed);
      }catch(e){console.error(e);feed.textContent="Could not load "+(type==="posts"?"posts":"reposts")+": "+e.message;}
    },
    editProfile(p){
      const area=this.overlay?.querySelector("#mfMyProfile");if(!area)return;
      area.innerHTML=`<div class="mf-network-card"><h3>Edit your profile</h3>
        <label class="mf-profile-label">Full name</label><input id="pfName" maxlength="100" value="${this.escape(p.full_name||"")}" placeholder="Your full name">
        <label class="mf-profile-label">Professional headline</label><input id="pfHeadline" maxlength="160" value="${this.escape(p.headline||"")}" placeholder="e.g. Entrepreneur | Software Developer | Student">
        <label class="mf-profile-label">Location</label><input id="pfLocation" maxlength="120" value="${this.escape(p.location||"")}" placeholder="City, Country">
        <label class="mf-profile-label">About you</label><textarea id="pfBio" maxlength="2000">${this.escape(p.bio||"")}</textarea>
        <label class="mf-profile-label">Skills and expertise</label><textarea id="pfSkills" maxlength="1500">${this.escape(p.skills||"")}</textarea>
        <label class="mf-profile-label">Company or organisation</label><input id="pfCompany" maxlength="150" value="${this.escape(p.company||"")}">
        <label class="mf-profile-label">Professional experience</label><textarea id="pfExperience" maxlength="2000">${this.escape(p.experience||"")}</textarea>
        <label class="mf-profile-label">Website or portfolio</label><input id="pfWebsite" maxlength="300" value="${this.escape(p.website||"")}" placeholder="https://example.com">
        <hr class="mf-network-divider"><label class="mf-profile-label">Profile photo (maximum 5 MB)</label><input type="file" id="pfAvatar" accept="image/*" style="display:block;margin:8px 0">
        <label class="mf-profile-label">Cover image (maximum 5 MB)</label><input type="file" id="pfCover" accept="image/*" style="display:block;margin:8px 0">
        <div id="pfStatus" class="mf-network-muted"></div><div class="mf-network-actions"><button class="mf-orange" id="pfSave">Save Profile</button><button class="mf-dark" id="pfCancel">Cancel</button></div></div>`;
      area.querySelector("#pfCancel").onclick=()=>this.showProfile(p,true);
      area.querySelector("#pfSave").onclick=()=>this.saveProfile(p);
    },
    async saveProfile(oldProfile){
      const sb=this.client(),user=this.user(),area=this.overlay?.querySelector("#mfMyProfile");
      if(!sb||!user||!area)return;
      const $=id=>area.querySelector("#"+id),button=$("pfSave"),status=$("pfStatus"),website=$("pfWebsite").value.trim();
      if(website&&!/^https?:\/\/.+/i.test(website)){status.textContent="Please enter a website beginning with https:// or http://";return;}
      button.disabled=true;button.textContent="Saving...";status.textContent="Saving your profile...";
      try{
        let avatar=oldProfile.avatar_url||null,cover=oldProfile.cover_image_url||null;
        if($("pfAvatar").files[0])avatar=await this.uploadProfileImage($("pfAvatar").files[0],"avatar");
        if($("pfCover").files[0])cover=await this.uploadProfileImage($("pfCover").files[0],"cover");
        const updates={full_name:$("pfName").value.trim(),headline:$("pfHeadline").value.trim(),location:$("pfLocation").value.trim(),bio:$("pfBio").value.trim(),skills:$("pfSkills").value.trim(),company:$("pfCompany").value.trim(),experience:$("pfExperience").value.trim(),website,avatar_url:avatar,cover_image_url:cover,updated_at:new Date().toISOString()};
        if(!updates.full_name)throw new Error("Please enter your full name.");
        const {error}=await sb.from("profiles").update(updates).eq("id",user.id);if(error)throw error;
        const {data:p,error:readError}=await sb.from("profiles").select("*").eq("id",user.id).single();if(readError)throw readError;
        alert("Your profile has been updated!");this.showProfile(p,true);
      }catch(e){console.error(e);status.textContent="Could not save: "+e.message;button.disabled=false;button.textContent="Save Profile";}
    },
    async viewMemberProfile(id){this.saveNavigation();this.chatUserId=null;this.viewingProfileId=id;this.activeSection="My Profile";await this.render();},

    async publish(){
      const sb=this.client(),user=this.user();if(!sb||!user)return alert("Please sign in first.");
      const content=this.overlay.querySelector("#mfPostText").value.trim(),file=this.selectedFile,button=this.overlay.querySelector("#mfPublish");
      if(!content&&!file)return alert("Write something or choose a photo or video.");
      button.disabled=true;button.textContent="Publishing...";
      try{
        let mediaUrl=null,mediaType=null;
        if(file){
          const ext=file.name.split(".").pop()||"file",path=`${user.id}/posts/${Date.now()}.${ext}`;
          const {error}=await sb.storage.from("marketflow-media").upload(path,file,{upsert:false});if(error)throw error;
          mediaUrl=sb.storage.from("marketflow-media").getPublicUrl(path).data.publicUrl;
          mediaType=file.type.startsWith("video/")?"video":"image";
        }
        const {error}=await sb.from("posts").insert({user_id:user.id,content,media_url:mediaUrl,media_type:mediaType});if(error)throw error;
        alert("Your post has been published!");await this.render();
      }catch(e){console.error(e);alert("Could not publish: "+e.message);button.disabled=false;button.textContent="Publish";}
    },
    getStoragePath(url){
      try{const parsed=new URL(url),marker="/storage/v1/object/public/marketflow-media/",i=parsed.pathname.indexOf(marker);return i<0?null:decodeURIComponent(parsed.pathname.slice(i+marker.length));}
      catch{return null;}
    },
    async deletePost(post){
      const user=this.user(),sb=this.client();if(!user||!sb||post.user_id!==user.id)return alert("You can only delete your own posts.");
      if(!confirm("Are you sure you want to delete this post?"))return;
      try{
        const {error}=await sb.from("posts").delete().eq("id",post.id).eq("user_id",user.id);if(error)throw error;
        if(post.media_url){const path=this.getStoragePath(post.media_url);if(path)await sb.storage.from("marketflow-media").remove([path]);}
        alert("Your post has been deleted.");await this.refreshCurrentFeed();
      }catch(e){alert("Could not delete your post: "+e.message);}
    },
    async refreshCurrentFeed(){
      if(this.activeSection==="Bookmarks")await this.loadBookmarks();
      else if(this.activeSection==="My Profile"){
        const profileId=this.viewingProfileId||this.user()?.id;
        if(profileId)await this.loadProfileActivity(profileId,this.profileActivityType||"posts");
      }else await this.loadFeed();
    },

    async toggleLike(postId,button){
      const sb=this.client(),user=this.user();if(!sb||!user)return alert("Please sign in to like posts.");
      button.disabled=true;
      try{
        const {data:post,error:postError}=await sb.from("posts").select("user_id").eq("id",postId).maybeSingle();
        if(postError)throw postError;
        const {data:existing,error:checkError}=await sb.from("post_likes").select("post_id,user_id").eq("post_id",postId).eq("user_id",user.id).maybeSingle();
        if(checkError)throw checkError;
        const result=existing?await sb.from("post_likes").delete().eq("post_id",postId).eq("user_id",user.id):await sb.from("post_likes").insert({post_id:postId,user_id:user.id});
        if(result.error)throw result.error;
        if(!existing&&post?.user_id)await this.createSocialNotification(post.user_id,"like",{post_id:postId});
        await this.refreshCurrentFeed();
      }catch(e){console.error(e);alert("Could not update like: "+e.message);button.disabled=false;}
    },
    async toggleRepost(postId,button){
      const sb=this.client(),user=this.user();if(!sb||!user)return alert("Please sign in to repost.");
      button.disabled=true;
      try{
        const {data:post,error:postError}=await sb.from("posts").select("user_id").eq("id",postId).maybeSingle();
        if(postError)throw postError;
        const {data:existing,error}=await sb.from("post_reposts").select("id").eq("post_id",postId).eq("user_id",user.id).maybeSingle();if(error)throw error;
        const result=existing?await sb.from("post_reposts").delete().eq("post_id",postId).eq("user_id",user.id):await sb.from("post_reposts").insert({post_id:postId,user_id:user.id});
        if(result.error)throw result.error;
        if(!existing&&post?.user_id)await this.createSocialNotification(post.user_id,"repost",{post_id:postId});
        await this.refreshCurrentFeed();
      }catch(e){console.error(e);alert("Could not repost: "+e.message);button.disabled=false;}
    },
    async toggleBookmark(postId,button){
      const sb=this.client(),user=this.user();if(!sb||!user)return alert("Please sign in to bookmark posts.");
      button.disabled=true;
      try{
        const {data:existing,error}=await sb.from("post_bookmarks").select("id").eq("post_id",postId).eq("user_id",user.id).maybeSingle();if(error)throw error;
        const result=existing?await sb.from("post_bookmarks").delete().eq("post_id",postId).eq("user_id",user.id):await sb.from("post_bookmarks").insert({post_id:postId,user_id:user.id});
        if(result.error)throw result.error;
        await this.refreshCurrentFeed();
      }catch(e){console.error(e);alert("Could not update bookmark: "+e.message);button.disabled=false;}
    },
    async toggleComments(postId){
      const panel=this.overlay?.querySelector(`[data-comments-panel="${postId}"]`);if(!panel)return;
      panel.classList.toggle("open");
      if(panel.classList.contains("open"))await this.loadComments(postId,panel);
    },
    async loadComments(postId,panel){
      const sb=this.client();if(!sb||!panel)return;
      panel.innerHTML='<div class="mf-network-muted">Loading comments...</div>';
      try{
        const {data:comments,error}=await sb.from("post_comments").select("*").eq("post_id",postId).order("created_at",{ascending:true}).limit(100);
        if(error)throw error;
        let profileMap={};
        if(comments?.length){
          const ids=[...new Set(comments.map(c=>c.user_id))];
          const {data:profiles,error:pe}=await sb.from("profiles").select("id,full_name").in("id",ids);if(pe)throw pe;
          (profiles||[]).forEach(p=>profileMap[p.id]=p);
        }
        panel.innerHTML=`<div class="mf-comments-list">${comments?.length?comments.map(c=>`<div class="mf-comment"><strong>${this.escape(profileMap[c.user_id]?.full_name||"MarketFlow member")}</strong><div>${this.escape(c.content||"")}</div><div class="mf-network-muted">${this.escape(new Date(c.created_at).toLocaleString())}</div></div>`).join(""):'<p class="mf-network-muted">No comments yet. Start the conversation.</p>'}</div>
          <div class="mf-comment-compose"><input type="text" maxlength="2000" placeholder="Write a comment..." data-comment-input="${postId}"><button class="mf-orange" data-submit-comment="${postId}">Send</button></div>`;
        const input=panel.querySelector("[data-comment-input]");
        const send=()=>this.submitComment(postId,input,panel);
        panel.querySelector("[data-submit-comment]").onclick=send;
        input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();send();}});
      }catch(e){console.error(e);panel.textContent="Could not load comments: "+e.message;}
    },
    async submitComment(postId,input,panel){
      const sb=this.client(),user=this.user();if(!sb||!user||!input)return;
      const content=input.value.trim();if(!content)return;
      const button=panel.querySelector("[data-submit-comment]");button.disabled=true;button.textContent="Sending...";
      try{
        const {data:post,error:postError}=await sb.from("posts").select("user_id").eq("id",postId).maybeSingle();
        if(postError)throw postError;
        const {error}=await sb.from("post_comments").insert({post_id:postId,user_id:user.id,content});if(error)throw error;
        if(post?.user_id)await this.createSocialNotification(post.user_id,"comment",{post_id:postId});
        await this.loadComments(postId,panel);
        const count=panel.closest("article")?.querySelector(`[data-comment-count="${postId}"]`);
        if(count)count.textContent=String(Number(count.textContent||0)+1);
      }catch(e){console.error(e);alert("Could not post comment: "+e.message);button.disabled=false;button.textContent="Send";}
    },

    async loadFeed(){
      const sb=this.client(),feed=this.overlay?.querySelector("#mfFeed");if(!sb||!feed)return;
      feed.textContent="Loading posts...";
      try{
        const {data:posts,error}=await sb.from("posts").select("*").order("created_at",{ascending:false}).limit(50);
        if(error)throw error;
        await this.renderPostCollection(posts||[],feed);
      }catch(e){console.error(e);feed.textContent="Unable to load posts: "+e.message;}
    },

    async loadBookmarks(){
      const sb=this.client(),user=this.user(),feed=this.overlay?.querySelector("#mfBookmarksFeed");if(!sb||!user||!feed)return;
      feed.textContent="Loading bookmarks...";
      try{
        const {data:marks,error}=await sb.from("post_bookmarks").select("post_id,created_at").eq("user_id",user.id).order("created_at",{ascending:false});
        if(error)throw error;
        if(!marks?.length){feed.innerHTML='<p class="mf-network-muted">You have no saved posts yet. Use the Bookmark button on a post to save it here.</p>';return;}
        const ids=marks.map(x=>x.post_id);
        const {data:posts,error:pe}=await sb.from("posts").select("*").in("id",ids).order("created_at",{ascending:false});if(pe)throw pe;
        await this.renderPostCollection(posts||[],feed);
      }catch(e){console.error(e);feed.textContent="Unable to load bookmarks: "+e.message;}
    },
    async renderPostCollection(posts,feed){
      const sb=this.client(),user=this.user();if(!feed||!sb)return;
      if(!posts.length){feed.innerHTML='<p class="mf-network-muted">No posts to show yet.</p>';return;}
      const ids=[...new Set(posts.map(p=>p.user_id))],postIds=posts.map(p=>p.id);
      const [pr,lr,cr,rr,br]=await Promise.all([
        sb.from("profiles").select("id,full_name,headline,avatar_url").in("id",ids),
        sb.from("post_likes").select("post_id,user_id").in("post_id",postIds),
        sb.from("post_comments").select("post_id").in("post_id",postIds),
        sb.from("post_reposts").select("post_id,user_id").in("post_id",postIds),
        sb.from("post_bookmarks").select("post_id,user_id").eq("user_id",user.id).in("post_id",postIds)
      ]);
      for(const r of [pr,lr,cr,rr,br])if(r.error)throw r.error;
      const profileMap={};(pr.data||[]).forEach(p=>profileMap[p.id]=p);
      const likes={},comments={},reposts={},liked=new Set(),reposted=new Set(),bookmarked=new Set();
      (lr.data||[]).forEach(x=>{likes[x.post_id]=(likes[x.post_id]||0)+1;if(x.user_id===user.id)liked.add(x.post_id);});
      (cr.data||[]).forEach(x=>comments[x.post_id]=(comments[x.post_id]||0)+1);
      (rr.data||[]).forEach(x=>{reposts[x.post_id]=(reposts[x.post_id]||0)+1;if(x.user_id===user.id)reposted.add(x.post_id);});
      (br.data||[]).forEach(x=>bookmarked.add(x.post_id));
      feed.innerHTML=posts.map(post=>{
        const p=profileMap[post.user_id]||{},name=this.escape(p.full_name||"MarketFlow member");
        const initial=this.escape((p.full_name||"M").charAt(0).toUpperCase());
        const avatar=p.avatar_url?`<img class="mf-network-avatar" src="${this.escape(p.avatar_url)}" alt="${name}">`:`<div class="mf-network-avatar-placeholder">${initial}</div>`;
        const media=post.media_type==="image"&&post.media_url?`<img class="mf-network-media" src="${this.escape(post.media_url)}" alt="Post image">`:post.media_type==="video"&&post.media_url?`<video class="mf-network-media" src="${this.escape(post.media_url)}" controls playsinline></video>`:"";
        const del=user&&post.user_id===user.id?`<div class="mf-network-post-actions"><button class="mf-delete" data-delete-post="${this.escape(post.id)}">Delete post</button></div>`:"";
        const isLiked=liked.has(post.id),isReposted=reposted.has(post.id),isBookmarked=bookmarked.has(post.id);
        return `<article class="mf-network-card" id="mf-post-${this.escape(post.id)}" data-post-card="${this.escape(post.id)}">
          <div class="mf-post-person" data-view-profile="${this.escape(post.user_id)}">${avatar}<div class="mf-network-profile-info">
            <div class="mf-network-profile-name">${name}</div><div class="mf-network-muted">${this.escape(p.headline||"")}</div>
            <div class="mf-network-muted">${this.escape(new Date(post.created_at).toLocaleString())}</div>
          </div></div>
          ${post.content?`<div class="mf-network-post">${this.escape(post.content)}</div>`:""}${media}
          <div class="mf-post-like-row">
            <button class="mf-like-button ${isLiked?"liked":""}" data-like-post="${this.escape(post.id)}">${isLiked?"♥ Liked":"♡ Like"}</button><span class="mf-social-count">${likes[post.id]||0}</span>
            <button class="mf-social-button" data-toggle-comments="${this.escape(post.id)}">💬 Comment</button><span class="mf-social-count" data-comment-count="${this.escape(post.id)}">${comments[post.id]||0}</span>
            <button class="mf-social-button ${isReposted?"selected":""}" data-repost-post="${this.escape(post.id)}">${isReposted?"↻ Reposted":"↻ Repost"}</button><span class="mf-social-count">${reposts[post.id]||0}</span>
            <button class="mf-social-button ${isBookmarked?"selected":""}" data-bookmark-post="${this.escape(post.id)}">${isBookmarked?"★ Saved":"☆ Bookmark"}</button>
            <button class="mf-social-button" data-toggle-post-share="${this.escape(post.id)}">↗ Share</button>
          </div>
          <div class="mf-post-share-panel" data-post-share-panel="${this.escape(post.id)}">
            <div class="mf-post-share-title">Share this post</div>
            <div class="mf-network-muted">Share this exact post with people outside MarketFlow.</div>
            <div class="mf-post-share-buttons">
              <button class="mf-post-share-copy" data-copy-post-link="${this.escape(post.id)}">Copy Post Link</button>
              <button data-share-post-platform="whatsapp" data-post-id="${this.escape(post.id)}">WhatsApp</button>
              <button data-share-post-platform="facebook" data-post-id="${this.escape(post.id)}">Facebook</button>
              <button data-share-post-platform="x" data-post-id="${this.escape(post.id)}">X</button>
              <button data-share-post-platform="telegram" data-post-id="${this.escape(post.id)}">Telegram</button>
              <button data-share-post-platform="native" data-post-id="${this.escape(post.id)}">More Options</button>
            </div>
            <div class="mf-post-share-status" data-post-share-status="${this.escape(post.id)}"></div>
          </div>
          <div class="mf-comments-panel" data-comments-panel="${this.escape(post.id)}"></div>${del}
        </article>`;
      }).join("");
      feed.querySelectorAll("[data-delete-post]").forEach(b=>b.onclick=()=>{const p=posts.find(x=>x.id===b.dataset.deletePost);if(p)this.deletePost(p);});
      feed.querySelectorAll("[data-like-post]").forEach(b=>b.onclick=()=>this.toggleLike(b.dataset.likePost,b));
      feed.querySelectorAll("[data-toggle-comments]").forEach(b=>b.onclick=()=>this.toggleComments(b.dataset.toggleComments));
      feed.querySelectorAll("[data-repost-post]").forEach(b=>b.onclick=()=>this.toggleRepost(b.dataset.repostPost,b));
      feed.querySelectorAll("[data-bookmark-post]").forEach(b=>b.onclick=()=>this.toggleBookmark(b.dataset.bookmarkPost,b));
      feed.querySelectorAll("[data-view-profile]").forEach(b=>b.onclick=()=>this.viewMemberProfile(b.dataset.viewProfile));
      feed.querySelectorAll("[data-toggle-post-share]").forEach(b=>b.onclick=()=>this.togglePostShare(b.dataset.togglePostShare));
      feed.querySelectorAll("[data-copy-post-link]").forEach(b=>b.onclick=()=>this.copyPostLink(b.dataset.copyPostLink));
      feed.querySelectorAll("[data-share-post-platform]").forEach(b=>{
        b.onclick=()=>{
          const post=posts.find(p=>p.id===b.dataset.postId);
          if(post)this.sharePost(b.dataset.sharePostPlatform,post);
        };
      });
    },

    profileCard(p,connection,currentUserId){
      const name=this.escape(p.full_name||"MarketFlow member");
      const headline=this.escape(p.headline||"MarketFlow member");
      const avatar=p.avatar_url
        ?`<img class="mf-network-avatar" src="${this.escape(p.avatar_url)}" alt="">`
        :`<div class="mf-network-avatar-placeholder">${this.escape((p.full_name||"M").charAt(0).toUpperCase())}</div>`;
      let action="";
      if(!connection)action=`<button class="mf-orange" data-connect="${this.escape(p.id)}">Connect</button>`;
      else if(connection.status==="accepted")action=`<button class="mf-dark" disabled>Connected ✓</button>`;
      else if(connection.status==="pending"&&connection.requester_id===currentUserId)action=`<button class="mf-dark" data-cancel-connect="${this.escape(p.id)}">Requested</button>`;
      else if(connection.status==="pending")action=`<button class="mf-dark" disabled>Respond to request below</button>`;
      else action=`<button class="mf-dark" disabled>Request declined</button>`;
      return `<div class="mf-network-card"><div class="mf-network-profile">${avatar}<div class="mf-network-profile-info">
        <div class="mf-network-profile-name">${name}</div><div class="mf-network-muted">${headline}</div>
        ${p.location?`<div class="mf-network-muted">${this.escape(p.location)}</div>`:""}
        </div></div>${p.bio?`<div class="mf-network-profile-bio">${this.escape(p.bio)}</div>`:""}
        <div class="mf-network-actions"><button class="mf-dark" data-view-profile="${this.escape(p.id)}">View Profile</button><button class="mf-orange" data-message-member="${this.escape(p.id)}">Message</button>${action}</div></div>`;
    },

    async loadDiscover(term=""){
      const sb=this.client(),user=this.user(),results=this.overlay?.querySelector("#mfDiscoverResults");if(!sb||!user||!results)return;
      results.textContent="Searching members...";
      try{
        let query=sb.from("profiles").select("id,full_name,headline,bio,location,avatar_url,created_at").neq("id",user.id).order("created_at",{ascending:false}).limit(50);
        if(term.trim())query=query.ilike("full_name",`%${term.trim()}%`);
        const [{data:profiles,error},{data:connections,error:ce}]=await Promise.all([query,sb.from("connections").select("*").or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)]);
        if(error)throw error;if(ce)throw ce;
        const map={};(connections||[]).forEach(c=>map[c.requester_id===user.id?c.receiver_id:c.requester_id]=c);
        if(!profiles?.length){results.innerHTML='<p class="mf-network-muted">No members found. Try another name.</p>';return;}
        results.innerHTML=profiles.map(p=>this.profileCard(p,map[p.id],user.id)).join("");this.attachProfileActions(results);
      }catch(e){console.error(e);results.textContent="Could not find members: "+e.message;}
    },

    attachProfileActions(container){
      container.querySelectorAll("[data-connect], [data-cancel-connect]").forEach(b=>{
        b.onclick=()=>{
          if(b.disabled)return;
          if(b.dataset.connect)this.sendConnection(b.dataset.connect,b);
          else if(b.dataset.cancelConnect)this.cancelConnectionRequest(b.dataset.cancelConnect,b);
        };
      });
      container.querySelectorAll("[data-view-profile]").forEach(b=>b.onclick=()=>this.viewMemberProfile(b.dataset.viewProfile));
      container.querySelectorAll("[data-message-member]").forEach(b=>b.onclick=()=>this.openConversation(b.dataset.messageMember));
    },

    async sendConnection(receiverId,button){
      const sb=this.client(),user=this.user();if(!sb||!user||!button||button.disabled)return;
      button.disabled=true;const originalText=button.textContent;button.textContent="Sending...";
      try{
        const {data:connection,error}=await sb.from("connections").insert({requester_id:user.id,receiver_id:receiverId,status:"pending"}).select("id").single();
        if(error)throw error;
        button.classList.remove("mf-orange");button.classList.add("mf-dark");button.textContent="Requested";
        button.removeAttribute("data-connect");button.setAttribute("data-cancel-connect",receiverId);button.disabled=false;
        await this.createSocialNotification(receiverId,"connection_request",{connection_id:connection.id});
        await this.updateSocialNotificationCount();
      }catch(e){console.error("Could not send connection request:",e);button.textContent=originalText||"Connect";button.disabled=false;}
    },
    async cancelConnectionRequest(receiverId,button){
      const sb=this.client(),user=this.user();if(!sb||!user||!button||button.disabled)return;
      button.disabled=true;const originalText=button.textContent;button.textContent="Cancelling...";
      try{
        const {data:connection,error:findError}=await sb.from("connections").select("id").eq("requester_id",user.id).eq("receiver_id",receiverId).eq("status","pending").maybeSingle();
        if(findError)throw findError;if(!connection)throw new Error("Pending request not found.");
        const {error}=await sb.from("connections").delete().eq("id",connection.id).eq("requester_id",user.id).eq("status","pending");
        if(error)throw error;
        button.classList.remove("mf-dark");button.classList.add("mf-orange");button.textContent="Connect";
        button.removeAttribute("data-cancel-connect");button.setAttribute("data-connect",receiverId);button.disabled=false;
        await this.updateSocialNotificationCount();
      }catch(e){console.error("Could not cancel connection request:",e);button.textContent=originalText||"Requested";button.disabled=false;}
    },

    async loadIncomingRequests(){
      const sb=this.client(),user=this.user(),box=this.overlay?.querySelector("#mfIncomingRequests");if(!sb||!user||!box)return;
      box.textContent="Loading requests...";
      try{
        const {data:requests,error}=await sb.from("connections").select("*").eq("receiver_id",user.id).eq("status","pending").order("created_at",{ascending:false});if(error)throw error;
        if(!requests?.length){box.innerHTML='<p class="mf-network-muted">No pending connection requests.</p>';return;}
        const ids=requests.map(r=>r.requester_id),{data:profiles,error:pe}=await sb.from("profiles").select("id,full_name,headline,avatar_url").in("id",ids);if(pe)throw pe;
        const map={};(profiles||[]).forEach(p=>map[p.id]=p);
        box.innerHTML=requests.map(r=>{const p=map[r.requester_id]||{};return `<div class="mf-network-card"><b>${this.escape(p.full_name||"MarketFlow member")}</b><div class="mf-network-muted">${this.escape(p.headline||"")}</div><div class="mf-network-actions"><button class="mf-orange" data-accept="${this.escape(r.id)}">Accept</button><button class="mf-dark" data-reject="${this.escape(r.id)}">Reject</button></div></div>`;}).join("");
        box.querySelectorAll("[data-accept]").forEach(b=>b.onclick=()=>this.respondConnection(b.dataset.accept,"accepted"));
        box.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>this.respondConnection(b.dataset.reject,"rejected"));
      }catch(e){console.error(e);box.textContent="Could not load requests: "+e.message;}
    },
    async respondConnection(id,status){
      const sb=this.client(),user=this.user();if(!sb||!user)return;
      try{
        const {data:connection,error:fetchError}=await sb.from("connections").select("requester_id").eq("id",id).eq("receiver_id",user.id).eq("status","pending").maybeSingle();
        if(fetchError)throw fetchError;
        const {error}=await sb.from("connections").update({status,updated_at:new Date().toISOString()}).eq("id",id).eq("status","pending");if(error)throw error;
        if(status==="accepted"&&connection?.requester_id)await this.createSocialNotification(connection.requester_id,"connection_accepted",{connection_id:id});
        alert(status==="accepted"?"Connection accepted!":"Connection request rejected.");await this.loadIncomingRequests();await this.loadDiscover(this.overlay.querySelector("#mfMemberSearch")?.value||"");
      }catch(e){alert("Could not update request: "+e.message);}
    },
    async loadConnections(){
      const sb=this.client(),user=this.user(),box=this.overlay?.querySelector("#mfConnectionsList");if(!sb||!user||!box)return;
      box.textContent="Loading connections...";
      try{
        const {data:connections,error}=await sb.from("connections").select("*").eq("status","accepted").or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`).order("updated_at",{ascending:false});if(error)throw error;
        if(!connections?.length){box.innerHTML='<p class="mf-network-muted">You have no connections yet. Visit Discover to find people.</p>';return;}
        const ids=connections.map(c=>c.requester_id===user.id?c.receiver_id:c.requester_id),{data:profiles,error:pe}=await sb.from("profiles").select("id,full_name,headline,bio,location,avatar_url").in("id",ids);if(pe)throw pe;
        const map={};(profiles||[]).forEach(p=>map[p.id]=p);
        box.innerHTML=ids.map(id=>map[id]?this.profileCard(map[id],{status:"accepted"},user.id):"").join("");this.attachProfileActions(box);
      }catch(e){console.error(e);box.textContent="Could not load connections: "+e.message;}
    },

    async loadMessages(){const area=this.overlay?.querySelector("#mfMessagesArea");if(!area)return;if(this.chatUserId)await this.renderConversation(this.chatUserId);else await this.renderInbox();},
    async renderInbox(){
      const sb=this.client(),user=this.user(),area=this.overlay?.querySelector("#mfMessagesArea");if(!sb||!user||!area)return;
      area.innerHTML='<div class="mf-network-status">Loading your inbox...</div>';
      try{
        const {data:messages,error}=await sb.from("messages").select("*").or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order("created_at",{ascending:false}).limit(300);if(error)throw error;
        if(!messages?.length){area.innerHTML=`<h3>Your Messages</h3><p class="mf-network-muted">Your inbox is empty. Visit Discover and message someone to start a conversation.</p><button class="mf-orange" id="mfFindPeople">Find People</button>`;area.querySelector("#mfFindPeople").onclick=()=>this.navigate("Discover");return;}
        const latest={};messages.forEach(m=>{const other=m.sender_id===user.id?m.recipient_id:m.sender_id;if(!latest[other])latest[other]=m;});
        const ids=Object.keys(latest),{data:profiles,error:pe}=await sb.from("profiles").select("id,full_name,headline,avatar_url").in("id",ids);if(pe)throw pe;
        const profileMap={};(profiles||[]).forEach(p=>profileMap[p.id]=p);
        area.innerHTML=`<h3>Your Messages</h3><p class="mf-network-muted">Your private conversations</p><div id="mfInboxList">${ids.map(id=>{
          const p=profileMap[id]||{},m=latest[id],name=this.escape(p.full_name||"MarketFlow member"),avatar=p.avatar_url?`<img class="mf-network-avatar" src="${this.escape(p.avatar_url)}" alt="">`:`<div class="mf-network-avatar-placeholder">${this.escape(name.charAt(0))}</div>`,unread=m.recipient_id===user.id&&!m.read_at;
          return `<div class="mf-chat-row" data-open-chat="${this.escape(id)}">${avatar}<div class="mf-chat-row-info"><div class="mf-chat-row-name">${name} ${unread?'<span style="color:#ff963d">• New</span>':""}</div><div class="mf-chat-preview">${m.sender_id===user.id?"You: ":""}${this.escape(m.content||"")}</div></div><div class="mf-chat-time">${this.escape(new Date(m.created_at).toLocaleDateString())}</div></div>`;
        }).join("")}</div><div class="mf-network-actions"><button class="mf-dark" id="mfFindPeople">Find People</button></div>`;
        area.querySelectorAll("[data-open-chat]").forEach(b=>b.onclick=()=>this.openConversation(b.dataset.openChat));
        area.querySelector("#mfFindPeople").onclick=()=>this.navigate("Discover");
      }catch(e){console.error(e);area.textContent="Could not load your messages: "+e.message;}
    },
    async openConversation(memberId){
      const user=this.user();if(!user||memberId===user.id)return;
      if(this.activeSection!=="Messages"||!this.chatUserId)this.saveNavigation();
      this.chatUserId=memberId;this.activeSection="Messages";await this.render();
    },
    async renderConversation(memberId){
      const sb=this.client(),user=this.user(),area=this.overlay?.querySelector("#mfMessagesArea");if(!sb||!user||!area)return;
      area.innerHTML='<div class="mf-network-status">Opening conversation...</div>';
      try{
        const {data:person,error:profileError}=await sb.from("profiles").select("id,full_name,headline,avatar_url").eq("id",memberId).single();if(profileError)throw profileError;
        const {data:messages,error}=await sb.from("messages").select("*").or(`and(sender_id.eq.${user.id},recipient_id.eq.${memberId}),and(sender_id.eq.${memberId},recipient_id.eq.${user.id})`).order("created_at",{ascending:true}).limit(200);if(error)throw error;
        const unread=(messages||[]).filter(m=>m.recipient_id===user.id&&!m.read_at).map(m=>m.id);
        if(unread.length){const {error:readError}=await sb.from("messages").update({read_at:new Date().toISOString()}).in("id",unread).eq("recipient_id",user.id);if(readError)console.warn(readError);}
        const name=this.escape(person.full_name||"MarketFlow member"),avatar=person.avatar_url?`<img class="mf-network-avatar" src="${this.escape(person.avatar_url)}" alt="">`:`<div class="mf-network-avatar-placeholder">${this.escape(name.charAt(0))}</div>`;
        area.innerHTML=`<div class="mf-network-profile">${avatar}<div class="mf-network-profile-info"><div class="mf-network-profile-name">${name}</div><div class="mf-network-muted">${this.escape(person.headline||"MarketFlow member")}</div></div></div><hr class="mf-network-divider"><div class="mf-chat-window">
          <div class="mf-chat-messages" id="mfChatMessages">${messages?.length?messages.map(m=>`<div class="mf-chat-bubble ${m.sender_id===user.id?"mine":""}">${this.escape(m.content)}<div class="mf-chat-time-small">${this.escape(new Date(m.created_at).toLocaleString())}</div></div>`).join(""):'<p class="mf-network-muted">This is the beginning of your conversation. Say hello!</p>'}</div>
          <div class="mf-chat-compose"><textarea id="mfMessageText" maxlength="5000" placeholder="Write a message..."></textarea><button class="mf-orange" id="mfSendMessage">Send</button></div><div id="mfMessageStatus" class="mf-network-muted"></div></div>`;
        const send=area.querySelector("#mfSendMessage"),input=area.querySelector("#mfMessageText"),sendMessage=()=>this.sendMessage(memberId);
        send.onclick=sendMessage;input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
        const chat=area.querySelector("#mfChatMessages");chat.scrollTop=chat.scrollHeight;
        await this.updateUnreadMessageCount();
      }catch(e){console.error(e);area.textContent="Could not open this conversation: "+e.message;}
    },
    async sendMessage(memberId){
      const sb=this.client(),user=this.user(),area=this.overlay?.querySelector("#mfMessagesArea"),input=area?.querySelector("#mfMessageText"),button=area?.querySelector("#mfSendMessage"),status=area?.querySelector("#mfMessageStatus");
      if(!sb||!user||!input||!button)return;
      const content=input.value.trim();if(!content)return;
      button.disabled=true;button.textContent="Sending...";if(status)status.textContent="";
      try{const {error}=await sb.from("messages").insert({sender_id:user.id,recipient_id:memberId,content});if(error)throw error;await this.renderConversation(memberId);}
      catch(e){console.error(e);if(status)status.textContent="Could not send message: "+e.message;button.disabled=false;button.textContent="Send";}
    },

    async updateUnreadMessageCount(){
      const sb=this.client(),user=this.user();if(!sb||!user)return;
      try{
        const {count,error}=await sb.from("messages").select("id",{count:"exact",head:true}).eq("recipient_id",user.id).is("read_at",null);
        if(error)throw error;
        const n=count||0,button=document.querySelector(".mf-network-launcher");
        if(button){
          let badge=button.querySelector(".mf-network-launcher-badge");
          if(!badge){badge=document.createElement("span");badge.className="mf-network-launcher-badge";button.appendChild(badge);}
          badge.textContent=n>99?"99+":String(n);badge.style.display=n?"inline-flex":"none";
          button.setAttribute("aria-label",n?`MarketFlow Network, ${n} unread messages`:"MarketFlow Network");
        }
        const tab=this.overlay?.querySelector("#mfMessagesBadge");
        if(tab){tab.textContent=n>99?"99+":String(n);tab.style.display=n?"inline-flex":"none";}
      }catch(e){console.warn("Could not update unread message count:",e);}
    },
    async showMessageNotification(message){
      const user=this.user(),sb=this.client();if(!user||!sb||!message?.id||this.notificationSeen.has(message.id))return;
      this.notificationSeen.add(message.id);
      if(this.overlay&&this.activeSection==="Messages"&&this.chatUserId===message.sender_id){
        await this.renderConversation(message.sender_id);await this.updateUnreadMessageCount();return;
      }
      try{
        const {data:sender}=await sb.from("profiles").select("full_name").eq("id",message.sender_id).maybeSingle();
        const senderName=sender?.full_name||"Someone",preview=String(message.content||"Sent you a message.");
        let toast=document.querySelector(".mf-message-notification");if(toast)toast.remove();
        toast=document.createElement("div");toast.className="mf-message-notification";toast.setAttribute("role","button");toast.setAttribute("tabindex","0");
        toast.innerHTML=`<strong>New message from ${this.escape(senderName)}</strong><p>${this.escape(preview.length>120?preview.slice(0,120)+"…":preview)}</p><small>Tap to open conversation →</small>`;
        const openChat=async()=>{
          toast.remove();clearTimeout(this.notificationToastTimer);
          if(!this.overlay)await this.open();
          this.navigationHistory=[];this.chatUserId=message.sender_id;this.viewingProfileId=null;this.activeSection="Messages";await this.render();
        };
        toast.onclick=openChat;toast.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openChat();}};
        document.body.appendChild(toast);clearTimeout(this.notificationToastTimer);
        this.notificationToastTimer=setTimeout(()=>toast.remove(),9000);
        await this.updateUnreadMessageCount();
      }catch(e){console.warn("Message notification error:",e);}
    },
    async stopMessageNotifications(){
      const sb=this.client();
      if(this.notificationChannel&&sb){try{await sb.removeChannel(this.notificationChannel);}catch(e){console.warn(e);}}
      this.notificationChannel=null;this.notificationUserId=null;this.notificationSeen.clear();
    },
    async startMessageNotifications(){
      const sb=this.client(),user=this.user();if(!sb||!user)return;
      if(this.notificationUserId===user.id&&this.notificationChannel){await this.updateUnreadMessageCount();return;}
      if(this.notificationUserId!==user.id)await this.stopMessageNotifications();
      this.notificationUserId=user.id;
      this.notificationChannel=sb.channel("marketflow-message-alerts-"+user.id)
        .on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"recipient_id=eq."+user.id},async payload=>{if(payload.new)await this.showMessageNotification(payload.new);})
        .subscribe(status=>console.log("MarketFlow message notifications:",status));
      await this.updateUnreadMessageCount();
    },

    async createSocialNotification(recipientId,type,extra={}){
      try{
        const sb=this.client(),user=this.user();
        if(!sb||!user||!recipientId||recipientId===user.id)return;
        const {error}=await sb.from("notifications").insert({recipient_id:recipientId,actor_id:user.id,type,...extra});
        if(error)console.warn("Social notification error:",error);
        else await this.updateSocialNotificationCount();
      }catch(error){console.warn("Social notification error:",error);}
    },
    async updateSocialNotificationCount(){
      try{
        const sb=this.client(),user=this.user();if(!sb||!user)return;
        const {count,error}=await sb.from("notifications").select("id",{count:"exact",head:true}).eq("recipient_id",user.id).is("read_at",null);
        if(error){console.warn("Notification count error:",error);return;}
        const badge=this.overlay?.querySelector("#mfNotificationsBadge");
        if(badge){badge.textContent=count>99?"99+":String(count||0);badge.style.display=count>0?"inline-flex":"none";}
      }catch(error){console.warn("Notification count error:",error);}
    },
    async loadSocialNotifications(){
      const sb=this.client(),user=this.user(),area=this.overlay?.querySelector("#mfNotificationsList");
      if(!sb||!user||!area)return;
      area.innerHTML='<div class="mf-network-muted">Loading notifications...</div>';
      try{
        const {data:items,error}=await sb.from("notifications").select("*").eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(100);
        if(error)throw error;
        if(!items?.length){area.innerHTML='<div class="mf-notification-empty">You’re all caught up.<br>No notifications yet.</div>';await this.updateSocialNotificationCount();return;}
        const actorIds=[...new Set(items.map(item=>item.actor_id))];
        const {data:profiles,error:profileError}=await sb.from("profiles").select("id,full_name").in("id",actorIds);
        if(profileError)throw profileError;
        const names={};(profiles||[]).forEach(profile=>names[profile.id]=profile.full_name||"A MarketFlow member");
        const labels={like:"liked your post",comment:"commented on your post",repost:"reposted your post",connection_request:"sent you a connection request",connection_accepted:"accepted your connection request"};
        area.innerHTML=items.map(item=>{
          const name=this.escape(names[item.actor_id]||"A MarketFlow member"),label=labels[item.type]||"interacted with you";
          return `<button class="mf-social-notification ${item.read_at?"":"unread"}" data-notification-id="${this.escape(item.id)}" data-actor-id="${this.escape(item.actor_id)}">
            <strong>${name}</strong><span>${label}</span><small>${this.escape(new Date(item.created_at).toLocaleString())}${item.read_at?"":" · New"}</small>
          </button>`;
        }).join("");
        area.querySelectorAll("[data-notification-id]").forEach(button=>{
          button.onclick=async()=>{
            const id=button.dataset.notificationId,actorId=button.dataset.actorId;
            const {error:readError}=await sb.from("notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("recipient_id",user.id);
            if(readError)console.warn("Could not mark notification as read:",readError);
            await this.updateSocialNotificationCount();await this.viewMemberProfile(actorId);
          };
        });
        await this.updateSocialNotificationCount();
      }catch(error){console.error("Could not load social notifications:",error);area.textContent="Could not load notifications: "+error.message;}
    },
    async markAllSocialNotificationsRead(){
      const sb=this.client(),user=this.user();if(!sb||!user)return;
      const button=this.overlay?.querySelector("#mfMarkAllNotifications");
      if(button){button.disabled=true;button.textContent="Updating...";}
      try{
        const {error}=await sb.from("notifications").update({read_at:new Date().toISOString()}).eq("recipient_id",user.id).is("read_at",null);
        if(error)throw error;
        await this.loadSocialNotifications();await this.updateSocialNotificationCount();
      }catch(error){console.warn("Mark notifications read error:",error);alert("Could not mark notifications as read: "+error.message);}
      finally{if(button){button.disabled=false;button.textContent="Mark all as read";}}
    }
  };

  window.MarketFlowNetwork=network;

  function addLauncher(){
    if(document.querySelector(".mf-network-launcher"))return;
    const button=document.createElement("button");
    button.className="mf-network-launcher";
    button.innerHTML='<span>MarketFlow Network</span><span class="mf-network-launcher-badge"></span>';
    button.onclick=()=>network.open();
    document.body.appendChild(button);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",addLauncher);
  else addLauncher();

  setInterval(async()=>{
    const sb=network.client();if(!sb)return;
    if(!network.notificationAuthSubscription&&sb.auth){
      const {data}=sb.auth.onAuthStateChange((event,session)=>{
        setTimeout(async()=>{
          if(session?.user)await network.startMessageNotifications();
          else{
            await network.stopMessageNotifications();
            const toast=document.querySelector(".mf-message-notification");if(toast)toast.remove();
          }
        },0);
      });
      network.notificationAuthSubscription=data?.subscription||null;
    }
    const user=network.user();
    if(user){
      await network.tryOpenSharedProfile();
      await network.tryOpenSharedPost();
      await network.startMessageNotifications();
      await network.updateSocialNotificationCount();
    }else if(network.notificationUserId)await network.stopMessageNotifications();
  },3000);

  setInterval(()=>{
    if(network.user()){
      network.updateUnreadMessageCount();
      network.updateSocialNotificationCount();
    }
  },15000);
})();
