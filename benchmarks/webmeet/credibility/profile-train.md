# profile-train

Train both signed VSS models on a single reader in an isolated directory.

## parameters

```json
{"project":{"type":"path"},"python":{"type":"path"},"work":{"type":"path"},"reader":{"type":"enum:rvss|brainvss"}}
```

## command

```bash
AXES_VERSION=v3/${reader} AXES_OUT=${work} OMP_NUM_THREADS=3 OPENBLAS_NUM_THREADS=2 ${python} models/profiling/training/axes.py ${work} ${reader}
```

## resources

```json
{"mode":"shared","memGiB":8,"stallTimeoutMs":900000,"priority":"normal","cwd":"${project}","launcher":false}
```

## inputs

```json
{"trainer":"models/profiling/training/axes.py"}
```
