# AI Sizer

A first-pass estimator that turns LLM, embedding and reranker workloads into a GPU cluster recommendation, for presales and solution engineers.

## Language

### Workload

**Sizing**:
One run of the tool: one or more Workloads in, one Recommendation for the cluster out. Forward (workload → hardware) unless a GPU Count Override is set.
_Avoid_: Quote, calculation, plan

**Workload**:
One Model with its own load, Workload Profile, Latency Targets and Workload Mode. A Sizing holds up to eight, all sharing one cluster.
_Avoid_: Use case, tenant, deployment, model entry

**Workload Mode**:
What a Workload does: LLM inference, LLM training, both, embedding, or reranking.
_Avoid_: Use case, scenario type

**Encoder Workload**:
An embedding or reranking Workload: one pass over the input per request, with no generated tokens. Sized from requests per second and a per-request latency target.
_Avoid_: Pooling workload, retrieval model

**Total Users**:
The number of people who have access to the service.
_Avoid_: Users, seats, named users

**Concurrency Ratio**:
The fraction of Total Users with a request in flight at the same instant.
_Avoid_: Active ratio, peak factor

**Concurrent Requests**:
The number of requests being generated at the same instant; Total Users × Concurrency Ratio, or, when a Request Rate is entered, that rate × the time one response takes at the Latency Targets. This, not Total Users, drives the Sizing.
_Avoid_: Concurrent users, active users, sessions

**Request Rate**:
Requests arriving per second at peak. The default way to enter the load of LLM inference, where it stays fixed when output length changes (the other way is Total Users × Concurrency Ratio); always used for an Encoder Workload.
_Avoid_: QPS, throughput, traffic

**Workload Profile**:
The shape of a typical request: average input tokens, average output tokens, and context length. Supplied by a preset (chat, RAG, code, agent) and editable. Output tokens count everything generated, including hidden reasoning tokens.
_Avoid_: Use case, scenario

**Cached Prefix**:
The share of a request's input tokens whose KV cache the engine already holds from an earlier request, and so does not prefill again.
_Avoid_: Prompt cache, cache hit rate

**Token Usage**:
The volume of tokens the workload consumes: aggregate input and output tokens per second at peak, and projected tokens per day and month.
_Avoid_: Token consumption, traffic

### Training

**Training**:
Fine-tuning an existing Model on a dataset. Pre-training a Model from scratch is out of scope.
_Avoid_: Pre-training, model building

**Training Method**:
How the Model is fine-tuned: LoRA, QLoRA, or a full fine-tune of all weights.
_Avoid_: Technique, tuning type

**Training Copy**:
One complete copy of the Model with its optimizer state, held on one or more GPUs in a single Node; copies train in parallel on different data.
_Avoid_: Worker, rank, replica

**Time to Finish**:
The wall-clock time for one Training run, including any hours it is paused. Optional as a target; always reported.
_Avoid_: Training time, duration, ETA

**Off-peak Window**:
The hours each day when inference traffic is low enough for Training to use the inference GPUs.
_Avoid_: Night window, idle time

### Latency

**TTFT**:
Time To First Token — the delay between sending a request and receiving the first output token.
_Avoid_: TTFP, first-token latency

**TPOT**:
Time Per Output Token — the average gap between successive output tokens after the first.
_Avoid_: Inter-token latency, token speed

**Latency Target**:
A ceiling the Sizing must satisfy: TTFT and TPOT for LLM inference, latency per request for an Encoder Workload. Distinct from the estimated values the Recommendation reports.
_Avoid_: SLA, SLO

### Hardware

**Model**:
An LLM, embedding model or reranker being served, or an LLM being fine-tuned. One per Workload.
_Avoid_: LLM model

**GPU**:
A single accelerator card of a given type.
_Avoid_: GPU card, card, accelerator

**Precision**:
The numeric format of a Model's weights as served (FP16, 8-bit, 4-bit). A user choice; the tool never changes it on its own.
_Avoid_: Quantization level, bits

**Replica**:
One independently serving copy of the Model, occupying part of a GPU, one or more GPUs in a Node, or several whole Nodes.
_Avoid_: Instance, deployment, shard

**Replica Layout**:
How one Replica is spread over GPUs, in vLLM's terms: tensor-parallel width (TP) × pipeline-parallel stages (PP). Replicas themselves are data-parallel (DP).
_Avoid_: Topology, sharding, GPU split

**Tensor Parallel (TP)**:
Each layer of the Model is split across the Replica's GPUs, adding both memory and speed.
_Avoid_: Model parallel, sharded

**Pipeline Parallel (PP)**:
The Model's layers are split into stages that run in sequence on different GPUs, adding memory but not speed; it allows odd GPU counts and Replicas that span Nodes.
_Avoid_: Layer split, stage split

**Data Parallel (DP)**:
Several independent Replicas serving the same Model side by side.
_Avoid_: Scale-out, horizontal scaling

**GPU Sharing**:
Letting a Replica occupy part of a GPU so the rest is free for other workloads: MIG (isolated slices) or time-slicing (turn-taking, no isolation).
_Avoid_: Fractional GPU, oversubscription

**Infeasible**:
Said of a GPU that cannot serve the Sizing: no allowed Replica Layout holds the Model, or the Latency Targets cannot be met at any count.
_Avoid_: Unsupported, incompatible

**Headroom**:
Extra capacity, as a percentage added to Concurrent Requests, for growth and bursts.
_Avoid_: Buffer, margin, overprovisioning

**Redundancy**:
One additional Node beyond what the load requires (N+1), so the service survives a Node failure.
_Avoid_: HA, failover, spare

**GPU Count Override**:
A GPU count fixed by the user in place of the one the tool would choose; the Recommendation then reports what that cluster can do.
_Avoid_: Manual count, reverse sizing

**GPU Pool**:
The GPUs of one type within a cluster. A cluster has one pool by default, or one per GPU type when each Workload picks its own GPU.
_Avoid_: Node group, partition, tier

**Node**:
One server holding a fixed number of GPUs.
_Avoid_: Server, host, box

**Node Shape**:
The per-GPU-type assumptions about a Node: GPUs per Node, rack units, and non-GPU power overhead.
_Avoid_: Server spec, chassis

**Binding Constraint**:
Whichever limit caps a Replica's capacity first: VRAM, the TPOT target, or the TTFT target.
_Avoid_: Bottleneck, limiting factor

**Hardware Footprint**:
The physical extent of a Recommendation: GPU count, Node count, total VRAM, power, and rack units. Excludes price.
_Avoid_: BOM, infrastructure

**Recommendation**:
The output of a Sizing: the chosen GPU, the Hardware Footprint, and what it supports — estimated TTFT, TPOT and token throughput for inference, Time to Finish for Training.
_Avoid_: Result, quote

### Estimation

**Estimate**:
Any performance figure the tool reports. Derived analytically from GPU and Model specs, never measured.
_Avoid_: Benchmark, measurement

**Optimization**:
A selectable change layered on top of the Standard Sizing, shown with the gain it brings to the Recommendation and the trade-off it carries. It never alters the entered inputs.
_Avoid_: Tuning, tip, suggestion

**Standard Sizing**:
The Sizing computed from the inputs exactly as entered, with no Optimization selected; the baseline every Optimization is compared against.
_Avoid_: Baseline, default calculation

**Assumed Factor**:
An Optimization's effect size that is chosen rather than derived from GPU and Model specs.
_Avoid_: Guess, heuristic

**Growth Plan**:
The same Sizing repeated year by year with the load growing at a set rate, on the GPU types chosen for year 1, showing when hardware is added and what each year costs.
_Avoid_: Roadmap, forecast, scaling plan

**Scenario**:
A saved Sizing, kept with the figures it produced, so options (another GPU, Model or set of Optimizations) can be compared side by side and reopened exactly.
_Avoid_: Option, version, quote

**Calibration**:
A correction factor for a specific Model–GPU pair, sourced from real measurements, that adjusts the Estimate.
_Avoid_: Override, tuning
