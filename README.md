# Concurrent-Safe REST API (Stock Decrement System)

## Core Assumptions
1. **High Concurrency Environment:** Multiple users are attempting to purchase the same product simultaneously (e.g., Flash Sale).
2. **Strict Inventory Rules:** Stock must never drop below 0 under any level of concurrency load.
3. **Network Instability:** Clients might retry failed or timed-out requests, making strict Idempotency handling mandatory.

## Architectural Strategies

### 1. Concurrency Control (Race Condition Prevention)
Instead of handling safety check inside application memory (which fails under race conditions), this system uses an **Atomic Database Query** constraint inside a managed transaction:
```sql
UPDATE inventory SET stock_count = stock_count - 1 WHERE item_id = $1 AND stock_count >= 1"# backend-ass." 
