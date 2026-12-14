---
name: ports-and-adapters
description: Use when structuring or reviewing a feature/service around domain-driven design, hexagonal / ports-and-adapters / clean architecture — deciding what is domain vs application vs infrastructure, where a port (interface) vs adapter (implementation) belongs, how to invert dependencies on a DB / HTTP client / message bus / external SDK, or how to wire and test it via a composition root. Also for "domain/port/adapter", "dependency inversion", "hexagonal", or "keep business logic free of I/O".
---

# Ports & Adapters (Hexagonal / DDD)

## Overview

**The dependency rule: source-code dependencies point inward. The domain knows nothing about I/O.**

The business logic (the "inside") defines _interfaces it needs_ — **ports**. The outside world (DB, HTTP, queues, third-party SDKs, clock, UUIDs) provides _implementations of those interfaces_ — **adapters**. Business logic depends only on ports, never on a concrete adapter. Because the arrows point inward, you can swap Postgres for Mongo, REST for a queue, or a real payment SDK for a fake — without touching a line of domain code.

This is the same idea whether it's called Hexagonal Architecture, Ports & Adapters, Clean Architecture, or the tactical layer of DDD.

## When to use / when NOT to

**Use when:** business rules are worth protecting from churn in I/O; you integrate real external systems (DB, payment/email/SDK, message bus); you want fast unit tests without spinning up infrastructure.

**Skip when:** the code _is_ the I/O (a thin CRUD endpoint, a one-off script, a glue Lambda). Wrapping trivial logic in ports and a composition root is ceremony with no payoff. Reach for it when there is a domain to protect.

## The layers (inside → outside)

| Layer                         | Contains                                                                       | Depends on                         | Knows about I/O?     |
| ----------------------------- | ------------------------------------------------------------------------------ | ---------------------------------- | -------------------- |
| **Domain**                    | Entities, value objects, invariants, pure domain services                      | Nothing (only other domain)        | No                   |
| **Application**               | Use-cases, **port interfaces**, orchestration                                  | Domain + ports (interfaces)        | No — only interfaces |
| **Infrastructure / Adapters** | Concrete implementations: repositories, gateways, SDK clients, controllers     | Application (implements its ports) | Yes                  |
| **Composition root**          | Instantiates adapters, injects them into use-cases, exposes wired entry points | Everything                         | Yes                  |

## Driving vs driven ports

There are two kinds of port, and mixing them up is the most common design mistake.

- **Driving / inbound (primary):** the outside _calls in_ to trigger a use-case. Adapters are controllers, CLI commands, queue/webhook consumers, **schedulers/cron jobs**. They translate an external request into a use-case call — they hold no business logic.
- **Driven / outbound (secondary):** the use-case _calls out_ for something it needs. Adapters are repositories, email/payment gateways, clocks. The port is **defined by the use-case's need**, not by the SDK's shape.

> A port is owned by the inside. Name it after _what the domain wants_ (`PaymentGateway.charge`), not after the tool (`StripeClient`). If you find yourself designing the port to mirror a library's API, the arrow is pointing the wrong way.

**A trigger is a driving adapter, not a port.** "Run this weekly", "on this webhook", "when this HTTP route is hit" are all driving adapters that _call_ a use-case. The use-case never defines a "schedule port" — it exposes `execute(...)` and stays unaware of what invoked it. What time it _is_, however, is a driven need: inject a `Clock` port (`now()`) instead of calling `new Date()` inside the domain, so time-dependent logic ("this week", "since last sync") stays testable.

**One use-case = one reason to be triggered.** If a class both syncs data _and_ emails a summary, that's two use-cases (two triggers, two responsibilities) sharing some ports — split them. A use-case that mutates-and-persists and a use-case that reads-and-computes are different even when they touch the same entity.

## Command vs query use-cases

Not every use-case mutates. A **command** use-case changes state (the `PayOrder` example below). A **query** use-case reads and computes — an aggregation, a projection, a report. The layering is identical: it depends on driven ports (repositories that return domain objects) and does its computing inside. A _pure calculation_ over domain data (totalling, categorizing, scoring) is a **domain service** — it has no I/O, so it lives in the domain and the query use-case orchestrates it. Don't push that math into an adapter (e.g. building the numbers inside the email adapter); the adapter only formats and sends.

## Dependency inversion & the composition root

Business logic receives its dependencies; it never constructs them. Constructor injection is enough — no DI framework required. The **composition root** is the single place (per feature / per entry point) where concrete adapters are created and injected. Everywhere else, code sees only interfaces.

## One complete example

```ts
// ---------- domain: pure, no imports from infrastructure ----------
export interface Order {
  id: string;
  customerEmail: string;
  totalCents: number;
  status: "pending" | "paid";
}

// ---------- application: ports (interfaces the use-case needs) ----------
// Driven ports — named for what the domain wants, not for the vendor.
export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<void>;
}
export interface PaymentGateway {
  charge(amountCents: number, ref: string): Promise<{ ok: boolean }>;
}
export interface Notifier {
  paymentReceived(email: string, orderId: string): Promise<void>;
}

// ---------- application: the use-case depends ONLY on ports ----------
export class PayOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly payments: PaymentGateway,
    private readonly notifier: Notifier,
  ) {}

  async execute(orderId: string): Promise<Order> {
    const order = await this.orders.findById(orderId);
    if (!order) throw new Error("OrderNotFound");
    if (order.status === "paid") return order; // idempotent — a domain rule, lives here

    const result = await this.payments.charge(order.totalCents, order.id);
    if (!result.ok) throw new Error("PaymentDeclined");

    const paid: Order = { ...order, status: "paid" };
    await this.orders.save(paid);
    await this.notifier.paymentReceived(paid.customerEmail, paid.id);
    return paid;
  }
}

// ---------- infrastructure: adapters implement the ports ----------
export class MongoOrderRepository implements OrderRepository {
  constructor(private readonly db: Db) {}
  async findById(id: string) {
    /* ...real Mongo query... */ return null;
  }
  async save(order: Order) {
    /* ...real Mongo write... */
  }
}
export class StripePaymentGateway implements PaymentGateway {
  constructor(private readonly stripe: Stripe) {}
  async charge(amountCents: number, ref: string) {
    const intent = await this.stripe.paymentIntents.create({
      amount: amountCents,
      currency: "usd",
      metadata: { ref },
    });
    return { ok: intent.status === "succeeded" };
  }
}

// ---------- composition root: the ONLY place adapters meet the use-case ----------
export function buildPayOrder(db: Db, stripe: Stripe): PayOrder {
  return new PayOrder(
    new MongoOrderRepository(db),
    new StripePaymentGateway(stripe),
    new EmailNotifier(/* ... */),
  );
}

// ---------- driving adapter: a trigger that CALLS the use-case (holds no logic) ----------
// A cron/queue/HTTP handler is a driving adapter. It never defines a port; it just invokes execute().
export function registerPayOrderWebhook(router: Router, payOrder: PayOrder) {
  router.post("/orders/:id/pay", async (req, res) => {
    const order = await payOrder.execute(req.params.id);
    res.json({ status: order.status });
  });
}
```

```ts
// ---------- test: fakes implement the same ports — no DB, no network ----------
class InMemoryOrders implements OrderRepository {
  constructor(private store = new Map<string, Order>()) {}
  async findById(id: string) {
    return this.store.get(id) ?? null;
  }
  async save(o: Order) {
    this.store.set(o.id, o);
  }
}
const okGateway: PaymentGateway = { charge: async () => ({ ok: true }) };
const noopNotifier: Notifier = { paymentReceived: async () => {} };

test("marks a pending order paid", async () => {
  const orders = new InMemoryOrders(new Map([["o1", pendingOrder]]));
  const paid = await new PayOrder(orders, okGateway, noopNotifier).execute(
    "o1",
  );
  expect(paid.status).toBe("paid");
});
```

## Testing strategy

- **Use-cases:** unit-test with in-memory / stub adapters (as above). Fast, no infrastructure, covers the business rules.
- **Adapters:** thin integration tests against the real thing (a test DB, a sandbox SDK) that verify _only_ the translation — the port contract in, the vendor call out. Keep business assertions out of these.
- Because ports are small interfaces, a hand-written fake is usually clearer than a mocking framework.

## Suggested folder layout

```
feature/
  domain/          # entities, value objects, invariants — zero I/O imports
  application/
    ports/         # interfaces the use-cases depend on
    use-cases/     # orchestration, depends only on ports + domain
  infrastructure/
    adapters/      # concrete implementations of the ports
  <feature>.factory.ts   # composition root: build + inject + export wired use-cases
```

Split types/constants into sibling files (`*.types.ts`, `*.constants.ts`) rather than clustering them at the top of an implementation file.

## Common mistakes

| Mistake                                                                                              | Fix                                                                                                        |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Anemic domain** — entities are bags of data, all logic sits in services                            | Put invariants and state transitions on the domain object; a use-case orchestrates, it isn't the rulebook. |
| **Infra types leak inward** — a `Stripe.PaymentIntent` or an ORM row appears in a use-case signature | Map at the adapter boundary; the inside sees only domain types.                                            |
| **Port shaped like the vendor** — `IStripeClient` with the SDK's methods                             | Define the port from the domain's need (`PaymentGateway.charge`); the adapter absorbs the SDK's shape.     |
| **`new` inside a use-case** — use-case constructs its own repo/gateway                               | Inject via constructor; construct only in the composition root.                                            |
| **No composition root** — adapters wired ad-hoc across many files                                    | One wiring point per feature/entry; everywhere else depends on interfaces.                                 |
| **Hexagon-ing trivial code** — ports + factory around a CRUD passthrough                             | Only isolate logic worth protecting; let thin I/O be thin.                                                 |
| **Repository returns vendor cursors / query builders**                                               | The port returns domain objects (or plain values); persistence details stop at the adapter.                |
| **`new Date()` / random / env read inside the domain** — time-dependent logic can't be tested        | Inject a `Clock` (and similar) as a driven port; the composition root supplies the real one.               |
| **Modelling a trigger as a port** — a "schedule port" or "cron port" the use-case depends on         | The trigger is a driving adapter that _calls_ `execute()`; the use-case stays unaware of what invoked it.  |

## Red flags — stop and reconsider

- A domain or use-case file imports a database driver, HTTP client, or vendor SDK.
- A port interface's method names match a third-party library's API one-to-one.
- You can't unit-test a use-case without a running database or network.
- Business decisions (what counts as "paid", "eligible", "overdue") live in an adapter or controller.
- A use-case calls `new Date()` directly, or a scheduler/route holds logic beyond invoking `execute()`.

All of these mean a dependency arrow points outward. Move the decision inward; keep the I/O at the edge.
