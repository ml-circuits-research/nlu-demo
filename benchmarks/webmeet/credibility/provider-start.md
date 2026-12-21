# provider-start

Start the configured local Qwen backend for a Ploinky Workers comparison when it is offline. The scheduler opens an exclusive GPU window. The project startup script takes the machine lock itself.

## parameters

```json
{"project":{"type":"path","doc":"Absolute path to the adjacent soplang-nlu repository"}}
```

## command

```bash
LOCAL_LLM_PARALLEL=16 LOCAL_LLM_CTX=262144 tools/local-llm.sh start --wait
```

## resources

```json
{"mode":"exclusive","memGiB":75,"stallTimeoutMs":900000,"priority":"normal","cwd":"${project}","launcher":false}
```

## inputs

```json
{"start":"tools/local-llm.sh","launcher":"tools/gpu-run.sh"}
```
