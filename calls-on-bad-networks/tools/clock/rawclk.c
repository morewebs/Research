#define _GNU_SOURCE
#include <time.h>
#include <unistd.h>
#include <sys/syscall.h>
int clock_gettime(clockid_t c, struct timespec *t){ if(c==CLOCK_MONOTONIC) c=CLOCK_MONOTONIC_RAW; return syscall(SYS_clock_gettime,c,t); }
