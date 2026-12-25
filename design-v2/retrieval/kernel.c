#include <wasm_simd128.h>
// y[i][j] = x[i] . w[j] + b[j]. h is a multiple of 4, o of 4 or 1
__attribute__((visibility("default"))) void linear(const float *x, int n, const float *w, const float *b, int h, int o, float *y) {
  for (int i = 0; i < n; i++) { const float *xi = x + (long)i * h; int j = 0;
    for (; j + 4 <= o; j += 4) { const float *a = w + (long)j * h, *c = a + h, *d = c + h, *e = d + h; v128_t s0 = wasm_f32x4_const(0,0,0,0), s1 = s0, s2 = s0, s3 = s0, t0 = s0, t1 = s0, t2 = s0, t3 = s0;
      for (int k = 0; k < h; k += 8) { v128_t p = wasm_v128_load(xi + k), q = wasm_v128_load(xi + k + 4);
        s0 = wasm_f32x4_add(s0, wasm_f32x4_mul(p, wasm_v128_load(a + k))); t0 = wasm_f32x4_add(t0, wasm_f32x4_mul(q, wasm_v128_load(a + k + 4)));
        s1 = wasm_f32x4_add(s1, wasm_f32x4_mul(p, wasm_v128_load(c + k))); t1 = wasm_f32x4_add(t1, wasm_f32x4_mul(q, wasm_v128_load(c + k + 4)));
        s2 = wasm_f32x4_add(s2, wasm_f32x4_mul(p, wasm_v128_load(d + k))); t2 = wasm_f32x4_add(t2, wasm_f32x4_mul(q, wasm_v128_load(d + k + 4)));
        s3 = wasm_f32x4_add(s3, wasm_f32x4_mul(p, wasm_v128_load(e + k))); t3 = wasm_f32x4_add(t3, wasm_f32x4_mul(q, wasm_v128_load(e + k + 4))); }
      s0 = wasm_f32x4_add(s0, t0); s1 = wasm_f32x4_add(s1, t1); s2 = wasm_f32x4_add(s2, t2); s3 = wasm_f32x4_add(s3, t3);
      v128_t u0 = wasm_i32x4_shuffle(s0, s1, 0, 4, 1, 5), u1 = wasm_i32x4_shuffle(s0, s1, 2, 6, 3, 7), v0 = wasm_i32x4_shuffle(s2, s3, 0, 4, 1, 5), v1 = wasm_i32x4_shuffle(s2, s3, 2, 6, 3, 7);
      v128_t r = wasm_f32x4_add(wasm_f32x4_add(wasm_i64x2_shuffle(u0, v0, 0, 2), wasm_i64x2_shuffle(u0, v0, 1, 3)), wasm_f32x4_add(wasm_i64x2_shuffle(u1, v1, 0, 2), wasm_i64x2_shuffle(u1, v1, 1, 3)));
      wasm_v128_store(y + (long)i * o + j, wasm_f32x4_add(r, wasm_v128_load(b + j))); }
    for (; j < o; j++) { const float *a = w + (long)j * h; float s = b[j]; for (int k = 0; k < h; k++) s += xi[k] * a[k]; y[(long)i * o + j] = s; } } }
