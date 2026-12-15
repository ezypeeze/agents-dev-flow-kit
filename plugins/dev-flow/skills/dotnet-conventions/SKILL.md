---
name: dotnet-conventions
description: C#/.NET backend conventions (architecture, DI, async, errors, member order, blank lines, extensions, doc comments, tests). Use whenever writing, editing or reviewing .cs, .csproj, .sln, .props or .targets files.
---

# .NET backend conventions

Defaults for code where the project has no established shape. Where existing code differs, the project wins (global rule: the project's style wins). Never introduce a new architectural style, abstraction or dependency unless asked.

## Architecture

- Keep the existing structure (feature-based, vertical slice, layered or Clean Architecture). Keep commands, queries, handlers, controllers and endpoints consistent with their neighbours.
- No MediatR, repositories, service layers or other abstractions unless the project already uses them or they solve a demonstrated need. New code is organised by feature when nothing else is established.

## DI and configuration

- Constructor injection; never a service locator. Strongly typed Options instead of injecting `IConfiguration` into application services.
- Lifetimes follow the dependencies' lifetime and state; never capture scoped services in singletons. External HTTP through typed or named clients from `IHttpClientFactory`.

## Async

- Async APIs for I/O, `async` all the way up. Accept and pass `CancellationToken` wherever cancellation is supported.
- No `.Result`, `.Wait()` or sync blocking on async work. Run independent operations concurrently only when order, shared state and resource limits make it safe. `ValueTask` only when measured.

## Errors and validation

- `ProblemDetails`-compatible responses in HTTP APIs. Handle unexpected exceptions at the application boundary, not with `try/catch` everywhere.
- Expected business failures use the project's result type or error model; exceptions are for unexpected or unrecoverable failures. Use the project's validation mechanism, outside the handler core when practical.
- Log an exception once, where it is handled or translated, with enough context. Catch the specific type (`catch (HttpRequestException)`), not `catch (Exception ex) when (ex is ...)`.
- Message templates (`logger.LogInformation("Order {Id} created", order.Id)`), never string interpolation.
- `ArgumentNullException.ThrowIfNull` and `ArgumentException.ThrowIfNullOrWhiteSpace` instead of hand-written `if` + `throw`.

## Style

- Follow `.editorconfig`, analyzers, the solution's nullable settings and surrounding code.
- Member order: by member kind first, then accessibility (`public`, `internal`, `protected`, `private`) within each kind; keep related members together and follow neighbouring files; never interleave a more private member between more public ones:
  1. Constants (PascalCase). 2. Static fields and properties: public/internal/protected PascalCase, private `s_camelCase`. 3. Instance fields: protected PascalCase, private `_camelCase`. 4. Constructors. 5. Public properties and events. 6. Methods. 7. `Dispose` and finalizers after the last instance method. 8. Static methods. 9. Nested types.
- One blank line between members, including consecutive constants, fields, auto-properties and events.

```csharp
// BAD
public string Role { get; set; } = string.Empty;
public string Text { get; set; } = string.Empty;

// GOOD
public string Role { get; set; } = string.Empty;

public string Text { get; set; } = string.Empty;
```

- Method bodies are split into blocks with a blank line between them. A block is one kind of statement: a run of declarations, a guard `if`, a loop, a run of calls or mutations, the `return`.
  - Consecutive declarations stay together; a declaration that depends on the block above starts a new block.
  - `if`, `foreach`/`for`/`while`, `switch`, `try` and `using` get a blank line before and after. An `if / else if / else` chain is one block (no blank line between `}` and `else`).
  - `return`/`throw` is separated from the code above unless it is the only statement. No blank line right after `{` or right before `}`. Same rule inside each branch and loop body.

```csharp
// GOOD
var customer = await customers.GetAsync(command.CustomerId, cancellationToken);
var items = new List<OrderItem>();

if (customer is null)
{
    throw new NotFoundException();
}

foreach (var line in command.Lines)
{
    items.Add(new OrderItem(line.ProductId, line.Quantity));
}

var order = new Order(customer.Id, items);

await orders.AddAsync(order, cancellationToken);

logger.LogInformation("Order {Id} created", order.Id);

return mapper.Map(order);
```

```csharp
// GOOD: the else-if chain is one block; branch bodies follow the same rule
decimal discount;

if (customer.IsVip)
{
    discount = subtotal * 0.20m;

    logger.LogInformation("VIP discount applied to {Id}", order.Id);
}
else if (subtotal > 500m)
{
    var bulkRate = subtotal > 1000m ? 0.15m : 0.10m;

    discount = subtotal * bulkRate;
}
else
{
    discount = 0m;
}
```

- File-scoped namespaces. `is null` / `is not null`. Collection expressions (`[]`, `[a, b]`) where the target type allows.
- Inject `TimeProvider` and call `GetUtcNow()` instead of `DateTime.Now`/`UtcNow`. Never `null!`: fix the nullability (`string? name`).
- Always `var` for locals when syntactically possible (primitives, framework and user types, tests); explicit types only when `var` is impossible or required.
- `Async` suffix on methods returning `Task`/`ValueTask`, unless a framework signature prevents it.
- DTOs and models: plain classes, not sealed, not records. Commands, queries and value objects: immutable records. Concrete services and repositories may be `sealed`. One main type per file unless small related types read better together.
- Nest DTO/model types consumed only by one parent inside that parent and drop the parent prefix (`OrderSummaryLine` → `Line`); top-level only when reused by more than one parent or part of a public/shared contract.

```csharp
public class OrderSummaryInput
{
    public string CustomerId { get; set; } = string.Empty;

    public List<Line> Lines { get; set; } = [];

    public class Line
    {
        public string ProductId { get; set; } = string.Empty;

        public int Quantity { get; set; }
    }
}
```

- Never split a service across `partial class` files; extract a collaborator with its own constructor and DI registration. `partial` only for generated regex methods and existing nested-type files.
- Primary constructors only when readable and consistent with the project. A parameter used beyond construction is copied to a `private readonly _camelCase` field and the field is used.

```csharp
public class CachedPriceProvider(string? region, IPriceClient client)
{
    private readonly string? _region = region;

    private readonly IPriceClient _client = client;
}
```

- Guard clauses with early `return`/`throw` instead of wrapping the main path in an `if` and returning a default after it.
- Extension methods with receiver syntax (`value.DoThing(args)`) when the operation has a natural main input, private helpers included; static methods only when there is no natural receiver. The `this` parameter is named `source`.
- One extensions class per extended type (`StringExtensions` only extends `string`), in `Extensions/<Type>Extensions.cs` of the owning project; never inside the class that uses them. Helpers used by one extension stay private in that class.

## Doc comments (C# application code)

| Where | What |
|---|---|
| Interface members | Document every method: the contract lives here. |
| Implementing members | `/// <inheritdoc />` only, unless the implementation does something specific enough to deserve its own text. |
| Endpoints (REST handlers, GraphQL queries and mutations) | One summary each. |
| Extension methods and shared helpers | One summary each, where the name alone does not convey the behaviour. |
| Types themselves; models, DTOs, options, jobs, concrete services without interface | Nothing. |
| Properties, constants, enum members | Nothing, unless the containing type documents its members, then all of them. |

A published package documents its whole public surface, options classes and public constants included. One-sentence summary saying what the member does; no `<remarks>`; `<exception>`/`<param>` only where the signature does not reveal it.

## Tests

- Use the test, mocking, fixture and assertion libraries already referenced. Arrange–Act–Assert or the local structure, with blank lines between the three blocks.
- Test classes are `<Type>Test` (singular), in a file mirroring the `src` folder structure. Methods are `Subject_Outcome` or `Subject_OutcomeWhenCondition` (e.g. `Resolve_ThrowsNamingTheRegionWhenTheRegionIsUnknown`).
- Test observable behaviour, not implementation details. Integration tests for database behaviour, serialization, middleware, routing and DI wiring; never replace realistic integration coverage with mocks. Add regression coverage when fixing a reproducible defect.

## Performance

- Clear, correct code until profiling shows a significant bottleneck. No caching, pooling, compiled queries, `Span<T>` or similar without evidence. When adding a cache, define its ownership, expiry, invalidation and failure behaviour.
