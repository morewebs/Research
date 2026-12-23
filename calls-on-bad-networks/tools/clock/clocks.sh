# Do the WSL clocks agree? Sample wall, monotonic and raw over 20 s.
cat > /tmp/clk.c <<'C'
#include <stdio.h>
#include <time.h>
#include <unistd.h>
double g(int c){struct timespec t;clock_gettime(c,&t);return t.tv_sec+t.tv_nsec/1e9;}
int main(){double r=g(CLOCK_REALTIME),m=g(CLOCK_MONOTONIC),w=g(CLOCK_MONOTONIC_RAW),pr=r,pm=m,pw=w,worst=0;
for(int i=0;i<2000;i++){usleep(10000);double a=g(CLOCK_REALTIME),b=g(CLOCK_MONOTONIC),c=g(CLOCK_MONOTONIC_RAW);
 if(a-pr>0.3||b-pm>0.3||c-pw>0.3||a<pr||b<pm) printf("step real %.3f mono %.3f raw %.3f\n",a-pr,b-pm,c-pw); pr=a;pm=b;pw=c;}
printf("20s: real %.3f mono %.3f raw %.3f\n",pr-r,pm-m,pw-w);}
C
gcc -O2 -o /tmp/clk /tmp/clk.c && /tmp/clk
