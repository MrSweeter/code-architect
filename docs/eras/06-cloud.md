# Era 6: Cloud & Big Data (late 2010s)

The script leaves the player's machine: threads, cloud workers, a cache, load balancing. Production scales out.

## At a glance

- **Opened by:** `v5.0.0`, at 1,500 lifetime Commits.
- **Release:** `v6.0.0` opens Era 7.
- **RAM:** 54 GB.
- **Languages:** Go (native), Scala.
- **Anomaly:** `ddos_attack`.
- **Critical:** `region_down`.

## Look

A cloud console: slate (`#0b1222`) and cyan (`#22d3ee`), with a soft glow.

## Mechanic

**Scaling out.** Threads multiply the gain, the load balancer makes each thread pay more, workers add a share of the
whole production, and the cache makes lucky cycles bigger.

## Instructions

| id | Signature | What it does |
| :--- | :--- | :--- |
| `multi_thread` | `multiThread([niv])` | One more thread running the script in parallel per level. |
| `cloud_workers` | `spawnWorkers([niv])` | A share of the total production per level. Needs `multiThread()`. |
| `cache_layer` | `cache()` | Lucky cycles pay more per level. Needs `if_crit`. |
| `load_balancer` | `loadBalancer()` | Every thread produces more per level. Needs `spawnWorkers()`. |

## Anomaly

`ddos_attack`: `ALERT: Traffic Spike`. Half the free RAM slots are blocked until the spike ends. Patching it gives
**Data Mining**: one Commit.

## Story

The script runs on four thousand machines and starts taking its own shifts. Someone warms prev's cache before they do.
See [lore.md](../lore.md#6-the-cloud).
