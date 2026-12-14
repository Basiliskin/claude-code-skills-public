---
name: company-system-design
description: >
  Generate a high-quality Mermaid system design diagram for a specific
  company or product. The user provides a company website, product website,
  or company/product description. Research or analyze the provided information,
  identify the core business workflow, infer the most important backend and
  infrastructure components, and generate a clear system design focused on
  business requirements, scalability, availability, performance, reliability,
  and operational concerns. Never assume the company architecture is known
  unless explicitly documented. Clearly distinguish documented facts from
  architectural inference.
---

# Company System Design Generator

## Goal

Create a Mermaid system design diagram that explains how a company's
core product could work from a technical/system-design perspective.

The diagram must be:

- specific to the company
- driven by the company's actual product
- driven by its business workflow
- technically plausible
- easy to explain in a system-design interview
- visually clean
- focused on important components rather than every possible technology
- explicit about scalability, availability, latency, reliability, and data flow

The output should NOT be a generic:

Client → API → Database

architecture.

Instead, identify the company's important business operation and design the
system around it.

---

# Input

The user may provide:

1. Company website

Example:

https://example.com

OR

2. Product website

Example:

https://example.com/product

OR

3. Company/product description

Example:

"Healthcare platform that connects patients with healthcare providers."

OR

4. Website + additional requirements

Example:

"Design the system for provider matching.
Important requirements:

- fast response
- high availability
- appropriate specialization
- good service history"

---

# Core Principle

The architecture must answer:

> "What system would this company need in order to reliably deliver its
> core product experience?"

Do NOT start by selecting technologies.

Start with:

Business → Workflow → Requirements → Components → Data → Infrastructure

---

# Step 1 — Understand the Company

If a website is provided:

- inspect the website
- identify the primary product
- identify the users
- identify the main business workflows
- identify important entities
- identify important actions
- identify externally visible capabilities
- identify business constraints

If the website is inaccessible:

- use the supplied description
- state that the architecture is based on the provided information

Do not pretend that an inferred architecture is the company's actual architecture.

---

# Step 2 — Identify the Core Business Workflow

Find the single workflow that best represents the product.

Examples:

Healthcare:

Patient Request
→ Provider Matching
→ Provider Selection
→ Appointment
→ Confirmation

Payments:

Customer
→ Payment
→ Fraud Check
→ Authorization
→ Capture
→ Settlement

Food Delivery:

Customer
→ Order
→ Restaurant Acceptance
→ Driver Matching
→ Pickup
→ Delivery

Ride Sharing:

Passenger
→ Ride Request
→ Driver Matching
→ Driver Acceptance
→ Trip
→ Payment

E-commerce:

Customer
→ Search
→ Product Selection
→ Checkout
→ Payment
→ Inventory Reservation
→ Fulfillment

Video Platform:

User
→ Upload
→ Processing
→ Transcoding
→ Storage
→ CDN
→ Playback

The diagram should revolve around this workflow.

---

# Step 3 — Extract System Requirements

Convert the product workflow into system requirements.

Always consider:

## Performance

- response latency
- throughput
- real-time requirements
- synchronous vs asynchronous processing

## Availability

- service availability
- failure isolation
- redundancy
- graceful degradation
- retries

## Scalability

- horizontal scaling
- stateless services
- queues
- caching
- partitioning where appropriate

## Data

- primary data
- transactional data
- historical data
- search/index data
- cache
- event data

## Reliability

- idempotency
- retries
- dead-letter queues
- timeouts
- circuit breakers
- transactional consistency

## Concurrency

Consider race conditions whenever two users/processes can modify
the same resource.

Examples:

- appointment booking
- inventory reservation
- payment
- provider assignment
- driver assignment

## Observability

Include:

- metrics
- logs
- traces
- alerts
- business KPIs

Only include mechanisms relevant to the product.

---

# Step 4 — Identify Domain Components

Identify the minimum useful set of domain services.

Do not create a microservice for every noun.

Bad:

UserService
PatientService
ProviderService
ProviderNameService
ProviderAddressService
ProviderLanguageService
ProviderRatingService
...

Better:

Patient / User Service
Provider Service
Matching Service
Scheduling Service
Assignment Service
Notification Service

The number of components should be justified by actual responsibilities.

---

# Step 5 — Identify Data Stores

Choose storage based on access patterns.

Possible components:

- PostgreSQL / relational DB
- MongoDB / document DB
- Redis
- Elasticsearch / OpenSearch
- object storage
- event store
- analytics warehouse

Do NOT automatically include every database.

For every database ask:

> "Why does this data need this storage model?"

Examples:

Redis:

- hot availability
- short-lived reservations
- caching

PostgreSQL:

- appointments
- assignments
- transactional records

Search index:

- provider discovery
- specialty/location filtering

Object storage:

- medical documents
- uploaded files

---

# Step 6 — Identify Asynchronous Processing

Use queues/events when they solve an actual problem.

Good examples:

```text
Request
  ↓
Matching
  ↓
Offer
  ↓
Notification Queue
  ↓
Provider Notification
```

Possible reasons:

- prevent slow notification providers from blocking requests
- retry failed notifications
- absorb traffic spikes
- decouple services

Do not add Kafka simply because it is common in system-design diagrams.

---

# Step 7 — Design the Critical Path

The main user request should have a clearly visible critical path.

For example:

```text
Patient
   ↓
API
   ↓
Matching Service
   ↓
Provider Availability
   ↓
Ranking
   ↓
Assignment
```

Everything that does not need to block the user should preferably be asynchronous.

Example:

```text
Assignment
   ↓
Event
   ↓
Notification Queue
   ↓
Email / SMS / Push
```

---

# Step 8 — Design for the Company's Important Requirements

Translate requirements into architecture.

Example:

Requirement:

"Fast provider matching"

Architecture implications:

- indexed provider search
- cached availability
- precomputed provider metadata
- efficient ranking
- avoid synchronous calls to slow external systems

Requirement:

"High availability"

Architecture implications:

- multiple application instances
- replicated database
- health checks
- retries
- graceful degradation

Requirement:

"Correct specialization"

Architecture implications:

- provider credentials
- specialty metadata
- eligibility filtering
- matching rules

Requirement:

"Good service history"

Architecture implications:

- historical assignment records
- provider quality metrics
- ranking signals

Requirement:

"No double booking"

Architecture implications:

- transactional reservation
- unique constraints / locking
- idempotency
- concurrency control

---

# Step 9 — Healthcare Example

For a healthcare provider matching system, the architecture should revolve around:

```text
Patient Request
      ↓
Eligibility
      ↓
Provider Matching
      ↓
Availability
      ↓
Ranking
      ↓
Timed Offer
      ↓
Assignment
      ↓
Appointment
```

Important provider ranking signals may include:

- specialty match
- credentials
- insurance compatibility
- availability
- response time
- current capacity
- distance
- service history
- quality metrics
- previous assignments

The architecture should explain where these signals come from.

Example:

```text
Provider DB
    │
    ├── credentials
    ├── specialty
    ├── service history
    └── quality metrics
             │
             ↓
      Matching Service
             ↑
             │
      Availability Cache
             │
             ↓
        Ranking Engine
```

---

# Step 10 — Generate the Mermaid Diagram

Prefer Mermaid `architecture-beta` for infrastructure/service topology
when it makes the diagram clearer.

Use `flowchart` when the main purpose is business workflow.

Use multiple diagrams when necessary:

1. High-level architecture
2. Critical business flow
3. Optional sequence diagram for a complicated interaction

Do NOT force everything into one giant diagram.

---

# Preferred High-Level Structure

Use logical groups:

```text
Users / Clients
        ↓
Edge / API
        ↓
Core Domain Services
        ↓
Data & Infrastructure
        ↓
External Services
```

Example:

```mermaid
flowchart LR

    subgraph Client["Clients"]
        Patient["Patient App"]
        Provider["Provider App"]
    end

    subgraph Edge["API Layer"]
        API["API Gateway"]
    end

    subgraph Core["Healthcare Platform"]
        Case["Case Service"]
        Match["Matching Service"]
        Availability["Availability Service"]
        Assignment["Assignment Service"]
        Scheduling["Scheduling Service"]
        Notification["Notification Service"]
    end

    subgraph Data["Data Layer"]
        DB[("Primary DB")]
        Cache[("Availability Cache")]
        Search[("Provider Search Index")]
        Events[("Event Stream")]
    end

    subgraph External["External Services"]
        Insurance["Insurance Systems"]
        Messaging["Email / SMS / Push"]
    end

    Patient --> API
    Provider --> API

    API --> Case
    API --> Match

    Match --> Search
    Match --> Availability
    Match --> Case

    Match --> Assignment
    Assignment --> Scheduling

    Case --> DB
    Assignment --> DB
    Scheduling --> DB

    Availability --> Cache

    Assignment --> Events
    Events --> Notification

    Notification --> Messaging
    Case --> Insurance
```

This is an example only.

The actual diagram must be generated from the company/product information.

---

# Step 11 — Add Critical Reliability Paths

Show important failure handling.

Example:

```mermaid
flowchart TD

    Request["Patient Request"]
        --> Match["Matching Service"]

    Match --> Available{"Provider Available?"}

    Available -->|Yes| Offer["Create Provider Offer"]
    Available -->|No| Retry["Retry / Expand Search"]

    Offer --> Response{"Provider Responds?"}

    Response -->|Accept| Reserve["Reserve Appointment"]
    Response -->|Decline / Timeout| Next["Try Next Provider"]

    Next --> Offer

    Reserve --> Confirm["Confirm Assignment"]
```

The retry loop should only be shown when it represents a real business requirement.

---

# Step 12 — Make the Diagram Visually Strong

The diagram should communicate hierarchy immediately.

Use:

- 5–8 major groups
- short node names
- meaningful arrows
- limited crossing edges
- clear critical path
- different visual treatment for:
  - clients
  - core services
  - data
  - external systems
  - asynchronous infrastructure

Avoid:

- huge paragraphs inside nodes
- 30+ services in the first diagram
- random cloud services
- excessive arrows
- unnecessary databases
- technology-name decoration

---

# Step 13 — Validate Mermaid

Before returning the final diagram:

1. Check Mermaid syntax.
2. Check node IDs.
3. Check subgraph syntax.
4. Check arrow syntax.
5. Avoid reserved/problematic labels.
6. Avoid `end` as an unescaped lowercase flowchart node.
7. Keep labels concise.
8. Check that the diagram tells a coherent story.

Mermaid's official documentation notes that invalid or misspelled syntax can break diagrams, and recommends quoting labels when special characters create syntax problems. ([Mermaid][2])

---

# Step 14 — Separate Facts From Inference

This is extremely important.

Use three categories internally:

### Documented

Information explicitly found in the company's website or supplied by the user.

### Strong inference

Architecture that is highly likely to be required by the product.

### Design assumption

A reasonable implementation choice that is not known to be used
by the company.

Never write:

"The company uses Kafka."

unless the source explicitly says so.

Instead write:

"Kafka/Event Stream — proposed for asynchronous event processing."

---

# Final Output

Return:

## 1. Company Understanding

Short summary:

```text
Company:
Product:
Primary users:
Core workflow:
```

## 2. Key Requirements

Example:

```text
- Fast provider matching
- High availability
- Correct specialty matching
- Real-time availability
- No double booking
- Provider service history
- Reliable notifications
```

## 3. Architecture Decisions

Short explanation of why the important components exist.

Example:

```text
Matching Service
→ keeps the critical path focused on provider selection.

Availability Cache
→ avoids repeatedly querying the primary database.

Assignment Service
→ owns concurrency-sensitive provider/appointment reservation.

Message Queue
→ prevents notification failures from blocking assignment.
```

## 4. Mermaid Diagram

Return the Mermaid diagram in a single code block.

## 5. Critical Flow

Provide a small Mermaid sequence or flowchart showing the most important
business transaction.

## 6. Assumptions

Clearly list assumptions that are not documented.

Example:

```text
Assumptions:
- Provider availability is updated in near real time.
- Provider ranking is calculated synchronously for the initial request.
- Notifications are asynchronous.
- Assignment requires atomic reservation.
```

## 7. Trade-offs

Mention only meaningful trade-offs.

Example:

```text
Availability Cache
+ Fast reads
- Requires synchronization with provider schedules

Search Index
+ Fast filtering by specialty/location
- Eventually consistent

Queue
+ Reliable asynchronous processing
- Adds operational complexity
```

---

# Quality Bar

A good generated diagram should allow a senior engineer to answer:

1. What is the company's core business workflow?
2. What happens synchronously?
3. What happens asynchronously?
4. Where is the critical path?
5. Where is the data stored?
6. How does the system scale?
7. What happens when a dependency fails?
8. Where are race conditions possible?
9. How is availability maintained?
10. What data drives business decisions?
11. What is documented versus inferred?
12. Why does each major component exist?

If the diagram cannot answer these questions, improve the design before
returning it.
