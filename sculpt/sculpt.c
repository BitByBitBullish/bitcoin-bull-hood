// Tiny signed distance field sculptor. Shapes come in as a table of blended
// primitives, smooth meshes come out. Used offline only, never in the browser.
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float type, op, k, c[3], r[4], m[9], b[3], col[3], mir, bound; int poly, npoly; } Prim;
typedef struct { float x, y, z; } V;
static const float *POLY;
static inline float len3(float x,float y,float z){return sqrtf(x*x+y*y+z*z);}
static inline float clampf(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float mn(float a,float b){return a<b?a:b;} static inline float mx(float a,float b){return a>b?a:b;}
static float hash3(int x,int y,int z){unsigned h=(unsigned)x*374761393u+(unsigned)y*668265263u+(unsigned)z*2147483647u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777215.0f*2-1;}
static float noise3(float x,float y,float z){int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z);float fx=x-X,fy=y-Y,fz=z-Z;
 fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);float r=0;
 for(int i=0;i<8;i++){int a=i&1,b=(i>>1)&1,c=(i>>2)&1;r+=hash3(X+a,Y+b,Z+c)*(a?fx:1-fx)*(b?fy:1-fy)*(c?fz:1-fz);}return r;}
static float polyd(const float*p,int n,float x,float y){float d=1e9f;float s=1;
 for(int i=0,j=n-1;i<n;j=i,i++){float ex=p[2*j]-p[2*i],ey=p[2*j+1]-p[2*i+1],wx=x-p[2*i],wy=y-p[2*i+1];
  float t=clampf((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1),bx=wx-ex*t,by=wy-ey*t;d=mn(d,bx*bx+by*by);
  int c1=y>=p[2*i+1],c2=y<p[2*j+1],c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s;}return s*sqrtf(d);}
static float prim(const Prim*q,float x,float y,float z){
 if(q->mir>0.5f)x=fabsf(x);
 if(q->type==1){ // round cone a..b, r0 r1
  float bx=q->b[0]-q->c[0],by=q->b[1]-q->c[1],bz=q->b[2]-q->c[2];float l2=bx*bx+by*by+bz*bz,rr=q->r[0]-q->r[1],a2=l2-rr*rr,il2=1/l2;
  float px=x-q->c[0],py=y-q->c[1],pz=z-q->c[2];float yy=px*bx+py*by+pz*bz,zz=yy-l2;
  float qx=px*l2-bx*yy,qy=py*l2-by*yy,qz=pz*l2-bz*yy;float x2=qx*qx+qy*qy+qz*qz,y2=yy*yy*l2,z2=zz*zz*l2;
  float kk=(rr>0?1:rr<0?-1:0)*rr*rr*x2;
  if((zz>0?1:-1)*a2*z2>kk)return sqrtf(x2+z2)*il2-q->r[1];
  if((yy>0?1:-1)*a2*y2<kk)return sqrtf(x2+y2)*il2-q->r[0];
  return (sqrtf(x2*a2*il2)+yy*rr)*il2-q->r[0];}
 float dx=x-q->c[0],dy=y-q->c[1],dz=z-q->c[2];const float*m=q->m;
 float X=m[0]*dx+m[1]*dy+m[2]*dz,Y=m[3]*dx+m[4]*dy+m[5]*dz,Z=m[6]*dx+m[7]*dy+m[8]*dz;const float*r=q->r;
 if(q->type==0){float k0=len3(X/r[0],Y/r[1],Z/r[2]),k1=len3(X/(r[0]*r[0]),Y/(r[1]*r[1]),Z/(r[2]*r[2]));
  if(k1<1e-9f)return -mn(r[0],mn(r[1],r[2]));return k0*(k0-1)/k1;}
 if(q->type==2){float ax=fabsf(X)-r[0]+r[3],ay=fabsf(Y)-r[1]+r[3],az=fabsf(Z)-r[2]+r[3];
  return len3(mx(ax,0),mx(ay,0),mx(az,0))+mn(mx(ax,mx(ay,az)),0)-r[3];}
 if(q->type==3){float h=sqrtf(X*X+Z*Z)-r[0];return sqrtf(h*h+Y*Y)-r[1];}
 if(q->type==4){float a=sqrtf(X*X+Z*Z)-r[0]+r[3],b=fabsf(Y)-r[1]+r[3];return mn(mx(a,b),0)+sqrtf(mx(a,0)*mx(a,0)+mx(b,0)*mx(b,0))-r[3];}
 if(q->type==5){float d=polyd(POLY+2*q->poly,q->npoly,X,Y)+r[1],w=fabsf(Z)-r[0]+r[1];return mn(mx(d,w),0)+sqrtf(mx(d,0)*mx(d,0)+mx(w,0)*mx(w,0))-r[1];}
 return 1e9f;}
static float disp(const Prim*q,float x,float y,float z){ // displacement prims
 float X=(x-q->c[0])*q->r[1],Y=(y-q->c[1])*q->r[2],Z=(z-q->c[2])*q->r[3];
 float mask=1; if(q->b[0]>0){float d=len3(x-q->col[0],y-q->col[1],z-q->col[2]);mask=clampf(1-d/q->b[0],0,1);mask=mask*mask*(3-2*mask);}
 if(q->type==10)return mask*q->r[0]*(noise3(X,Y,Z)+0.5f*noise3(X*2.1f+7,Y*2.1f,Z*2.1f));
 if(q->type==11)return mask*q->r[0]*(1-fabsf(sinf(Y+0.6f*noise3(X,0,Z)))*1.0f); // quilted rolls
 if(q->type==12){float n=noise3(X,Y,Z);return mask*q->r[0]*(1-2*fabsf(n));} // creases
 if(q->type==13)return q->r[0]; // inflate
 return 0;}
float field(const Prim*P,int n,const float*poly,float x,float y,float z,float*col){
 POLY=poly;float d=1e9f;float w[3]={0,0,0},sw=0;float dd[256];
 for(int i=0;i<n;i++){const Prim*q=P+i;dd[i]=1e9f;
  if(q->type>=10){d-=disp(q,x,y,z);continue;}
  float e=prim(q,x,y,z);dd[i]=e;float k=q->k;int op=(int)q->op;
  if(op==0){if(k>0){float h=mx(k-fabsf(d-e),0)/k;d=mn(d,e)-h*h*k*0.25f;}else d=mn(d,e);}
  else if(op==1){e=-e;if(k>0){float h=mx(k-fabsf(d-e),0)/k;d=mx(d,e)+h*h*k*0.25f;}else d=mx(d,e);}
  else if(op==2){if(k>0){float h=mx(k-fabsf(d-e),0)/k;d=mx(d,e)+h*h*k*0.25f;}else d=mx(d,e);}
 }
 if(col){float m=1e9f;for(int i=0;i<n;i++)if(P[i].type<10&&P[i].op==0&&dd[i]<m)m=dd[i];
  for(int i=0;i<n;i++)if(P[i].type<10&&P[i].op==0){float kc=P[i].bound>0?P[i].bound:mx(P[i].k*0.22f,0.0008f);float ww=expf(-(dd[i]-m)/kc);sw+=ww;for(int c=0;c<3;c++)w[c]+=ww*P[i].col[c];}
  for(int c=0;c<3;c++)col[c]=w[c]/sw;
  for(int i=0;i<n;i++)if(P[i].type<10&&P[i].op==1&&P[i].col[0]>=0&&dd[i]<0.0015f)for(int c=0;c<3;c++)col[c]=P[i].col[c];}
 return d;}
// surface nets. returns counts, fills caller buffers
int mesh(const Prim*P,int n,const float*poly,const float*lo,const float*hi,float h,float*vout,int*fout,int maxv,int maxf,int*nf){
 int nx=(int)ceilf((hi[0]-lo[0])/h)+2,ny=(int)ceilf((hi[1]-lo[1])/h)+2,nz=(int)ceilf((hi[2]-lo[2])/h)+2;
 size_t N=(size_t)nx*ny*nz;float*g=malloc(N*4);int*id=malloc(N*4);const int B=6;
 for(size_t i=0;i<N;i++)g[i]=1;
 for(int k0=0;k0<nz;k0+=B)for(int j0=0;j0<ny;j0+=B)for(int i0=0;i0<nx;i0+=B){
  float cx=lo[0]+(i0+B*0.5f)*h,cy=lo[1]+(j0+B*0.5f)*h,cz=lo[2]+(k0+B*0.5f)*h;float d=field(P,n,poly,cx,cy,cz,0);int far=fabsf(d)>B*h*2.6f;
  for(int k=k0;k<k0+B&&k<nz;k++)for(int j=j0;j<j0+B&&j<ny;j++)for(int i=i0;i<i0+B&&i<nx;i++)
   g[((size_t)k*ny+j)*nx+i]=far?d:field(P,n,poly,lo[0]+i*h,lo[1]+j*h,lo[2]+k*h,0);}
 int nv=0,ff=0;
 #define G(i,j,k) g[((size_t)(k)*ny+(j))*nx+(i)]
 #define I(i,j,k) id[((size_t)(k)*ny+(j))*nx+(i)]
 for(int k=0;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int i=0;i<nx-1;i++){float c[8];int m=0;for(int q=0;q<8;q++){c[q]=G(i+(q&1),j+((q>>1)&1),k+(q>>2));if(c[q]<0)m|=1<<q;}
  I(i,j,k)=-1;if(m==0||m==255)continue;float sx=0,sy=0,sz=0;int cnt=0;
  static const int E[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
  for(int e=0;e<12;e++){int a=E[e][0],b=E[e][1];if((c[a]<0)==(c[b]<0))continue;float t=c[a]/(c[a]-c[b]);
   sx+=(a&1)+t*((b&1)-(a&1));sy+=((a>>1)&1)+t*(((b>>1)&1)-((a>>1)&1));sz+=(a>>2)+t*((b>>2)-(a>>2));cnt++;}
  if(nv>=maxv){free(g);free(id);return -1;}
  vout[3*nv]=lo[0]+(i+sx/cnt)*h;vout[3*nv+1]=lo[1]+(j+sy/cnt)*h;vout[3*nv+2]=lo[2]+(k+sz/cnt)*h;I(i,j,k)=nv++;}
 #define QUAD(a,b,c,d,f) {if(ff+2>maxf){free(g);free(id);return -2;}int A=a,B_=b,C=c,D=d;if(f){int t=B_;B_=D;D=t;}fout[3*ff]=A;fout[3*ff+1]=B_;fout[3*ff+2]=C;ff++;fout[3*ff]=A;fout[3*ff+1]=C;fout[3*ff+2]=D;ff++;}
 for(int k=1;k<nz-1;k++)for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){float s=G(i,j,k);
  if((s<0)!=(G(i+1,j,k)<0))QUAD(I(i,j-1,k-1),I(i,j,k-1),I(i,j,k),I(i,j-1,k),!(s<0))
  if((s<0)!=(G(i,j+1,k)<0))QUAD(I(i-1,j,k-1),I(i-1,j,k),I(i,j,k),I(i,j,k-1),!(s<0))
  if((s<0)!=(G(i,j,k+1)<0))QUAD(I(i-1,j-1,k),I(i,j-1,k),I(i,j,k),I(i-1,j,k),!(s<0))}
 free(g);free(id);*nf=ff;return nv;}
void finish(const Prim*P,int n,const float*poly,float*v,int nv,float eps,float*nrm,float*col,int steps,const Prim*A,int na,float aoR,float*ao){
 for(int i=0;i<nv;i++){float x=v[3*i],y=v[3*i+1],z=v[3*i+2];float gx=0,gy=1,gz=0;
  for(int s=0;s<=steps;s++){gx=field(P,n,poly,x+eps,y,z,0)-field(P,n,poly,x-eps,y,z,0);gy=field(P,n,poly,x,y+eps,z,0)-field(P,n,poly,x,y-eps,z,0);gz=field(P,n,poly,x,y,z+eps,0)-field(P,n,poly,x,y,z-eps,0);
   float L=len3(gx,gy,gz);if(L<1e-9f)L=1;gx/=L;gy/=L;gz/=L;if(s==steps)break;float d=clampf(field(P,n,poly,x,y,z,0),-eps*3,eps*3);x-=gx*d*0.8f;y-=gy*d*0.8f;z-=gz*d*0.8f;}
  v[3*i]=x;v[3*i+1]=y;v[3*i+2]=z;nrm[3*i]=gx;nrm[3*i+1]=gy;nrm[3*i+2]=gz;field(P,n,poly,x,y,z,col+3*i);
  float o=0,wt=0;for(int s=1;s<=5;s++){float t=aoR*s/5.0f;float d=field(A,na,poly,x+gx*t,y+gy*t,z+gz*t,0);float w=1.0f/s;o+=w*clampf(d/t,0,1);wt+=w;}ao[i]=o/wt;}
}
