#!/bin/sh
# Development checks for index.html. Not shipped: index.html stays the single file you share.
# Usage: sh tests/run.sh   (needs Node.js 18 or later)
cd "$(dirname "$0")/.." || exit 1
page=index.html
status=0
run() { "$@" || status=1; }

echo "== invariants: 6,000 random sizings checked against the calculation's own rules"
run node tests/invariants.js "$page"

echo "== longer output and prompts arriving together"
run node tests/output-length.js "$page"

echo "== sizing from requests per second"
run node tests/request-rate.js "$page"

echo "== the Load section: requests per second, or users and ratio"
run node tests/load-mode.js "$page"

echo "== benchmarks: speed model against published vLLM results (Llama 3.1 8B, H100)"
run node tests/benchmarks.js "$page" '{}' quiet

echo "== speed model against independent published results (NIM, InferenceX, Spheron)"
run node tests/benchmarks-wide.js "$page" | tail -1

echo "== calibration fits match the benchmark they were given"
run node tests/calibration.js "$page"

echo "== pages render without missing values"
for h in '' '#mode=both' '#mode=train&tmethod=full&model=llama33-70b&gpu=h100' '#mode=embed&model=bge-m3' \
         '#mode=rerank&model=bge-reranker-v2-m3&eitems=20&elat=500' '#gpu=b300&model=kimi-k31&users=4000' '#gpu=h100&model=llama33-70b&rps=2.5&opt=capout.batch.ttft&grow=50&gyrs=3' '#gpu=h100&rps=0.05&gcount=2' \
         '#gpu=h100&model=qwen35-4b&users=50&share=mig' '#gpu=h100&curr=THB&fx=33&cprice=80' \
         '#n=3&gpu=h100&red=1&share=mig&1.mode=embed&1.model=bge-m3&2.mode=rerank&2.model=bge-reranker-v2-m3' \
         '#gpu=h100&model=llama33-70b&grow=50&gyrs=4&red=1' \
         '#gpu=h100&model=llama33-70b&apiIn=0.2&apiOut=0.6' '#gpu=h100&model=gemma4-31b' '#gpu=h100&model=llama33-70b&rpd=2000' '#n=3&gpu=h100&1.mode=embed&1.model=bge-m3&2.mode=train&grow=100&gyrs=3'; do
  run node tests/render.js "$page" "$h"
done

echo "== multi-model cluster plans match the totals"
run node tests/cluster-plan.js "$page" \
  '#n=3&gpu=h100&1.model=llama33-70b&2.mode=embed&2.model=bge-m3&2.erps=50' \
  '#n=3&gpu=h100&red=1&share=mig&1.model=qwen35-4b&1.users=50&2.mode=rerank&2.model=bge-reranker-v2-m3&2.erps=2&2.eitems=20&2.elat=500' \
  '#n=2&gpu=b300&model=kimi-k31&users=100&1.model=qwen35-4b' \
  '#n=3&pools=mixed&1.model=llama31-8b&1.users=200&2.mode=embed&2.model=qwen3-emb-8b&2.erps=80' \
  '#n=2&gpu=h100&gcount=12&1.model=llama31-8b' | grep -E '^(ok|BAD|FAIL|INFEASIBLE)'

[ $status -eq 0 ] && echo "ALL CHECKS PASSED" || echo "SOME CHECKS FAILED"
exit $status
