// Finds the time of each sound of a known text in a recording: hidden Markov models with Gaussian mixtures,
// trained on the voice itself by Viterbi, beginning from an even division. One mixture per state of a sound.
// align <features> <graphs> <out> <rounds> <most mixtures> <train on every nth>
#include <math.h>
#include <omp.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define D 39
#define MM 32
static float *X; static int P, U; static int64_t N;
typedef struct { int64_t t0; int T, S; int32_t *pdf; int32_t *ps, *pl; uint8_t *first, *last; int32_t *init; } Utt;
static Utt *utt;
// How long each state lasts, learned from the voice: the cost to stay in it and to leave it.
#define LASTS 4.0f
#define BACK (1 << 30)
static float *stay, *leave;
static float *mu, *iv, *gc; static int *nm; // [P][MM][D]
static float lse(const float *a, int n) { float m = a[0]; for (int i = 1; i < n; i++) if (a[i] > m) m = a[i]; float s = 0; for (int i = 0; i < n; i++) s += expf(a[i] - m); return m + logf(s); }
static inline float gauss(const float *x, const float *m, const float *v) { float s = 0; for (int d = 0; d < D; d++) { float e = x[d] - m[d]; s += e * e * v[d]; } return s; }
static void rd(void *p, size_t s, size_t n, FILE *f) { if (fread(p, s, n, f) != n) { fprintf(stderr, "short file\n"); exit(1); } }
typedef struct { double *n, *s1, *s2; } Acc;
int main(int c, char **v) {
  FILE *f = fopen(v[1], "rb"); fseeko(f, 0, SEEK_END); N = ftello(f) / 4 / D; rewind(f);
  X = malloc(N * D * 4); rd(X, 4 * D, N, f); fclose(f);
  f = fopen(v[2], "rb"); int32_t h[2]; rd(h, 4, 2, f); P = h[0]; U = h[1]; utt = calloc(U, sizeof(Utt)); int64_t at = 0;
  for (int u = 0; u < U; u++) { int32_t q[3]; rd(q, 4, 3, f); Utt *z = utt + u; z->t0 = at; z->T = q[0]; z->S = q[1]; at += q[0];
    z->pdf = malloc(4 * z->S); rd(z->pdf, 4, z->S, f); z->ps = malloc(4 * (z->S + 1)); rd(z->ps, 4, z->S + 1, f); z->pl = malloc(4 * q[2] + 4); rd(z->pl, 4, q[2], f);
    z->first = malloc(z->S); rd(z->first, 1, z->S, f); z->last = malloc(z->S); rd(z->last, 1, z->S, f); z->init = malloc(4 * z->T); rd(z->init, 4, z->T, f); }
  fclose(f); if (at != N) { fprintf(stderr, "frames do not match\n"); return 1; }
  int rounds = atoi(v[4]), most = atoi(v[5]), nth = atoi(v[6]);
  mu = calloc((size_t)P * MM * D, 4); iv = calloc((size_t)P * MM * D, 4); gc = calloc(P * MM, 4); nm = calloc(P, sizeof(int)); for (int p = 0; p < P; p++) nm[p] = 1;
  stay = calloc(P, 4); leave = calloc(P, 4); double *cn = calloc(P, 8), *ce = calloc(P, 8);
  int nt = omp_get_max_threads(); Acc *acc = calloc(nt, sizeof(Acc));
  for (int t = 0; t < nt; t++) { acc[t].n = malloc(8 * P * MM); acc[t].s1 = malloc(8 * (size_t)P * MM * D); acc[t].s2 = malloc(8 * (size_t)P * MM * D); }
  int32_t *path = malloc(4 * N); float floorv[D]; { double a[D] = {0}, b[D] = {0}; for (int64_t i = 0; i < N; i += 7) for (int d = 0; d < D; d++) { a[d] += X[i * D + d]; b[d] += (double)X[i * D + d] * X[i * D + d]; } double n = (N + 6) / 7; for (int d = 0; d < D; d++) floorv[d] = 0.02 * (b[d] / n - a[d] / n * a[d] / n); }
  for (int r = 0; r <= rounds; r++) {
    int lastr = r == rounds; double like = 0; int64_t fr = 0; int fail = 0;
    for (int t = 0; t < nt; t++) { memset(acc[t].n, 0, 8 * P * MM); memset(acc[t].s1, 0, 8 * (size_t)P * MM * D); memset(acc[t].s2, 0, 8 * (size_t)P * MM * D); }
#pragma omp parallel for schedule(dynamic, 1) reduction(+ : like, fr, fail)
    for (int u = 0; u < U; u++) {
      if (!lastr && u % nth) continue;
      Utt *z = utt + u; Acc *A = acc + omp_get_thread_num(); float *x = X + z->t0 * D; int32_t *pa = path + z->t0; int T = z->T, S = z->S;
      if (r == 0) { for (int t = 0; t < T; t++) pa[t] = z->init[t]; }
      else {
        int *slot = malloc(4 * P); memset(slot, -1, 4 * P); int k = 0; int *use = malloc(4 * P);
        for (int s = 0; s < S; s++) if (slot[z->pdf[s]] < 0) { use[k] = z->pdf[s]; slot[z->pdf[s]] = k++; }
        float *ll = malloc(4 * k), *go = malloc(4 * S), *a = malloc(4 * S), *b = malloc(4 * S); uint8_t *bp = malloc((size_t)T * S);
        for (int t = 0; t < T; t++) {
          for (int s = 0; t && s < S; s++) go[s] = a[s] + leave[z->pdf[s]];
          for (int i = 0; i < k; i++) { int p = use[i]; float g[MM]; for (int m = 0; m < nm[p]; m++) g[m] = gc[p * MM + m] - 0.5f * gauss(x + t * D, mu + ((size_t)p * MM + m) * D, iv + ((size_t)p * MM + m) * D); ll[i] = lse(g, nm[p]); }
          uint8_t *bt = bp + (size_t)t * S;
          for (int s = 0; s < S; s++) { float best; int w = 0;
            if (!t) best = z->first[s] ? 0 : -1e30f;
            else { best = a[s] + stay[z->pdf[s]]; for (int i = z->ps[s]; i < z->ps[s + 1]; i++) { int q = z->pl[i]; float e = q & BACK ? go[q & ~BACK] - 25 : go[q]; if (e > best) { best = e; w = i - z->ps[s] + 1; } } }
            b[s] = best + ll[slot[z->pdf[s]]]; bt[s] = w; }
          float *tmp = a; a = b; b = tmp;
        }
        int s = -1; float best = -1e29f; for (int i = 0; i < S; i++) if (z->last[i] && a[i] > best) { best = a[i]; s = i; }
        if (s < 0) { fail++; for (int t = 0; t < T; t++) pa[t] = -1; }
        else { like += best; fr += T; for (int t = T - 1; t >= 0; t--) { pa[t] = s; int w = bp[(size_t)t * S + s]; if (w) s = z->pl[z->ps[s] + w - 1] & ~BACK; } }
        free(slot); free(use); free(ll); free(go); free(a); free(b); free(bp);
      }
      if (lastr || pa[0] < 0) continue;
      for (int t = 0; t < T; t++) { int p = z->pdf[pa[t]]; float g[MM], tot = 0; int M = nm[p]; const float *y = x + t * D;
        if (M > 1) { for (int m = 0; m < M; m++) g[m] = gc[p * MM + m] - 0.5f * gauss(y, mu + ((size_t)p * MM + m) * D, iv + ((size_t)p * MM + m) * D); tot = lse(g, M); }
        for (int m = 0; m < M; m++) { double w = M > 1 ? expf(g[m] - tot) : 1; if (w < 1e-4) continue; size_t o = (size_t)p * MM + m; A->n[o] += w; for (int d = 0; d < D; d++) { A->s1[o * D + d] += w * y[d]; A->s2[o * D + d] += w * y[d] * y[d]; } } }
    }
    fprintf(stderr, "round %d  likelihood %.3f  frames %lld  failed %d\n", r, fr ? like / fr : 0, (long long)fr, fail);
    if (lastr) break;
    memset(cn, 0, 8 * P); memset(ce, 0, 8 * P);
    for (int u = 0; u < U; u += nth) { Utt *z = utt + u; int32_t *pa = path + z->t0; if (pa[0] < 0) continue; for (int t = 0; t < z->T; t++) { int p = z->pdf[pa[t]]; cn[p]++; if (!t || pa[t] != pa[t - 1]) ce[p]++; } }
    for (int p = 0; p < P; p++) { double q = (ce[p] + 1) / (cn[p] + 4); stay[p] = LASTS * log(1 - q); leave[p] = LASTS * log(q); }
    for (int t = 1; t < nt; t++) { for (int i = 0; i < P * MM; i++) acc[0].n[i] += acc[t].n[i]; for (size_t i = 0; i < (size_t)P * MM * D; i++) { acc[0].s1[i] += acc[t].s1[i]; acc[0].s2[i] += acc[t].s2[i]; } }
    Acc *A = acc; int split = r >= 5 && r % 2 == 1; int tot = 0;
    for (int p = 0; p < P; p++) {
      double sum = 0; for (int m = 0; m < nm[p]; m++) sum += A->n[p * MM + m];
      if (sum < 20) { fprintf(stderr, r == 0 ? "state %d has hardly any sound\n" : "", p); if (r == 0) { for (int d = 0; d < D; d++) iv[((size_t)p * MM) * D + d] = 1; gc[p * MM] = -50; } continue; }
      int k = 0;
      for (int m = 0; m < nm[p]; m++) { size_t o = (size_t)p * MM + m; double n = A->n[o]; if (n < 15 && nm[p] > 1) continue; size_t q = (size_t)p * MM + k; double g = log(n / sum) - 0.5 * D * log(2 * M_PI);
        for (int d = 0; d < D; d++) { double e = A->s1[o * D + d] / n, w = A->s2[o * D + d] / n - e * e; if (w < floorv[d]) w = floorv[d]; mu[q * D + d] = e; iv[q * D + d] = 1 / w; g -= 0.5 * log(w); } gc[q] = g; A->n[q] = n; k++; }
      nm[p] = k;
      if (split) { int M = nm[p]; for (int m = 0; m < M && nm[p] < most; m++) if (A->n[p * MM + m] > 200) { size_t o = (size_t)p * MM + m, q = (size_t)p * MM + nm[p]++; gc[o] -= logf(2); gc[q] = gc[o]; for (int d = 0; d < D; d++) { float e = 0.2f / sqrtf(iv[o * D + d]); iv[q * D + d] = iv[o * D + d]; mu[q * D + d] = mu[o * D + d] + e; mu[o * D + d] -= e; } } }
      tot += nm[p];
    }
    fprintf(stderr, "   %d mixtures\n", tot);
  }
  f = fopen(v[3], "wb"); fwrite(path, 4, N, f); fclose(f); return 0;
}
